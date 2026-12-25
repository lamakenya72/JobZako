"""Job Zako daily updater.

Runs once a day on GitHub. It:
1. visits each official job page in sources.json and collects job adverts,
2. copies the NEA list of licensed agencies,
3. adds jobs and worker profiles you approved by hand,
4. writes www/data/jobs.json and www/data/agencies.json for the app.

If a source fails, its jobs from the last good run are kept, so one broken
site never empties the app. A report of what worked is written to
updater/last_run.txt.
"""
import datetime as dt
import hashlib
import io
import json
import re
import sys
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "www" / "data"
HERE = ROOT / "updater"
UA = {"User-Agent": "JobZakoBot/1.0 (+https://jobzako.co.ke; daily job list for Kenyan jobseekers)"}
TODAY = dt.date.today()
KEEP_CLOSED_DAYS = 30          # closed jobs stay this long, then drop off
KEEP_UNDATED_DAYS = 45         # jobs with no closing date drop off after this
JOB_WORDS = re.compile(r"vacanc|advert|recruit|job|position|career|post of|opening|nafasi|kazi|officer|assistant|driver|clerk|nurse|teacher|manager|engineer|technician|director|secretary|accountant|intern|attendant|analyst|lecturer|tutor|\.pdf$", re.I)
SKIP_WORDS = re.compile(r"guiding steps|how to apply|committee$|shortlist|interview|result|tender|cancel|award|bid|minutes|newsletter|login|log in|register|sign in|skip to|staff mail|webmail|status of|privacy|terms|cookie|contact us|about us|faq|download form|application form|portal", re.I)
MENU = re.compile(r"(^|[\s_-])(menu|navbar|nav|navigation|breadcrumbs?|topbar|top-bar)([\s_-]|$)", re.I)
GENERIC = {"jobs", "careers", "vacancies", "current vacancies", "job vacancies", "job vacancy", "advertised jobs", "current jobs", "read more", "more", "apply", "apply now", "view", "download", "click here", "internship opportunities", "opportunities", "recruitment"}
MONTHS = {m: i for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}
report = []


def log(msg):
    print(msg)
    report.append(msg)


def read_json(path, default):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except Exception:
        return default


def get(url, timeout=40, **kw):
    r = requests.get(url, headers=UA, timeout=timeout, **kw)
    r.raise_for_status()
    return r


def find_date(text, near=r"clos|deadline|on or before|not later than|by"):
    """Find a closing date such as '9th January 2027', '09/01/2027' or '2027-01-09' near the given words."""
    text = " ".join(text.split())
    spots = [m.end() for m in re.finditer(near, text, re.I)] or [0]
    for start in spots:
        chunk = text[start:start + 160]
        m = re.search(r"(\d{1,2})(?:st|nd|rd|th)?[\s-]+([A-Za-z]{3,9}),?[\s-]+(20\d\d)", chunk)
        if m and m.group(2)[:3].lower() in MONTHS:
            try:
                return dt.date(int(m.group(3)), MONTHS[m.group(2)[:3].lower()], int(m.group(1)))
            except ValueError:
                pass
        m = re.search(r"([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)", chunk)
        if m and m.group(1)[:3].lower() in MONTHS:
            try:
                return dt.date(int(m.group(3)), MONTHS[m.group(1)[:3].lower()], int(m.group(2)))
            except ValueError:
                pass
        m = re.search(r"(\d{1,2})[/.-](\d{1,2})[/.-](20\d\d)", chunk)
        if m:
            try:
                return dt.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
            except ValueError:
                pass
        m = re.search(r"(20\d\d)-(\d{2})-(\d{2})", chunk)
        if m:
            try:
                return dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
            except ValueError:
                pass
        if start == 0:
            break
    return None


def pdf_text(url):
    """Read the first pages of a PDF advert to find its closing date."""
    try:
        from pypdf import PdfReader
        r = get(url)
        if len(r.content) > 15_000_000:
            return ""
        reader = PdfReader(io.BytesIO(r.content))
        return " ".join((p.extract_text() or "") for p in reader.pages[:4])
    except Exception:
        return ""


def clean_title(t):
    t = re.sub(r"\.(pdf|docx?)$", "", t.strip(), flags=re.I)
    t = re.sub(r"[_\s]+", " ", t).strip(" -–:|")
    return t[:140]


AUTO_BAD = re.compile(r"^(jobs?|careers?|vacancies|job notices|jobs? / vacancies|careers? / jobs|expired.*|read (the )?(full|more).*|view all.*|selection|downloads?|resources?)$|shortlist|short-list|interview|successful|appointment of|nominees|fraudster|tender|supply and delivery|supply of|quotation|bid\b|act,? 20|bill,? 20|budget|appropriation|gazette|minutes|report|regulations|policy|financial statement|results|award|ballot|conference|postpon|open hours|caution|fraud|full profile|^web advert|click here|\bhere$|list of (applicants|candidates)|long ?list|^view( pdf)?$|^download|intake|admission|course|@", re.I)


def collect(source):
    """Return job adverts found on one source page."""
    page = get(source["url"])
    soup = BeautifulSoup(page.text, "html.parser")
    host = urlparse(source["url"]).netloc
    jobs, seen, titles = [], set(), set()
    for a in soup.find_all("a", href=True):
        href = urljoin(source["url"], a["href"])
        text = clean_title(a.get_text(" ") or a.get("title") or Path(urlparse(href).path).name)
        if len(text) < 6 or href in seen:
            continue
        blob = text + " " + href
        if not JOB_WORDS.search(blob) or SKIP_WORDS.search(blob):
            continue
        lh = urlparse(href).netloc
        ats = source.get("type") == "private" and re.search(r"myworkdayjobs\.com|successfactors|taleo\.net|smartrecruiters\.com|greenhouse\.io|lever\.co|bamboohr\.com|oraclecloud\.com|zohorecruit|breezy\.hr|workable\.com|recruitee\.com|teamtailor\.com|jobs\.|careers\.", lh)
        same_org = lh.split(".")[-2:] == host.split(".")[-2:] or (lh.endswith(".co.ke") and host.endswith(".co.ke") and lh.split(".")[-3:] == host.split(".")[-3:])
        if lh not in (host, "") and not lh.endswith(".go.ke") and not ats and not same_org:
            continue  # only official links
        ctx_block = None
        if text.lower().strip(" .") in GENERIC:
            continue
        if text.lower().strip(" .") in {"details", "view details", "more details", "see details", "job details", "view job", "read more"}:
            block = a
            heading = None
            for _ in range(5):
                block = block.parent
                if block is None:
                    break
                h = block.find(["h1", "h2", "h3", "h4", "h5", "strong"])
                if h and h.get_text(strip=True):
                    heading = clean_title(h.get_text(" "))
                    ctx_block = block
                    break
            if not heading or re.match(r"welcome|home|about", heading, re.I):
                continue
            text = heading
        if len(text) < 6 or (" " not in text and "-" in text):
            continue  # too short, or a web address slug
        years = [int(y) for y in re.findall(r"20\d\d", text + " " + href)]
        if years and max(years) < TODAY.year - (1 if TODAY.month <= 2 else 0):
            continue  # old advert
        if a.find_parent(["nav", "header", "footer"]) or any(MENU.search(" ".join(p.get("class", []) or []) + " " + (p.get("id") or "")) for p in list(a.parents)[:4] if getattr(p, "get", None)):
            continue  # skip website menus
        if text.lower() in titles:
            continue
        titles.add(text.lower())
        seen.add(href)
        context = ctx_block or a.find_parent(["tr", "li", "article", "div"])
        ctx_text = context.get_text(" ") if context else text
        closes = find_date(ctx_text)
        if not closes and href.lower().endswith(".pdf"):
            closes = find_date(pdf_text(href))
        if source.get("auto"):
            text = re.sub(r"^(view ?/ ?download|view|download|click here( to)?( view)?)\s*[:\-]?\s*", "", text, flags=re.I).strip()
        if source.get("auto"):  # stricter rules for pages the updater found by itself
            if "#" in href or href.startswith("mailto") or AUTO_BAD.search(text) or re.match(r"^[\w &/'’-]{2,40} \d{1,3}$", text) or len(text.split()) < 2:
                continue
            if not re.search(r"vacanc|advert|recruit|position|post of|job|career|intern|officer|assistant|clerk|driver|nurse|engineer|manager|director|accountant|teacher|technician|attendant|board members|chief|secretary|warden|inspector|chairperson", text + " " + href, re.I):
                continue
            yrs = [int(y) for y in re.findall(r"\b(20[12]\d)\b", text + " " + href + " " + ctx_text[:600])]
            if source.get("type") == "private":
                if not TITLE_WORDS.search(text) or re.search(r"\b(learn|find|view|search|join|life at|culture|how we|plan|profile|banking|services|team|access|career centre|recommend|noticed|categor)\b", text, re.I) or len(text.split()) > 10:
                    continue  # menus and category lists, not job adverts
                if yrs and max(yrs) < TODAY.year - 1:
                    continue  # company careers pages list current openings; only drop clearly old ones
            elif not closes and (not yrs or max(yrs) < TODAY.year - (1 if TODAY.month <= 2 else 0)):
                continue  # no date we can trust: probably an old notice
            if closes and closes < TODAY:
                continue
        jobs.append({
            "id": hashlib.sha1(href.encode()).hexdigest()[:12],
            "auto": bool(source.get("auto")),
            "sector": source.get("sector"),
            "type": source["type"],
            "title": text,
            "org": source["name"],
            "county": source.get("county"),
            "url": href,
            "source": host,
            "closes": closes.isoformat() if closes else None,
        })
    return jobs


def _dict_lists(o, out):
    """Find every list of records inside a JSON reply."""
    if isinstance(o, list):
        if o and all(isinstance(x, dict) for x in o[:5]):
            out.append(o)
        for x in o[:50]:
            _dict_lists(x, out)
    elif isinstance(o, dict):
        for v in o.values():
            _dict_lists(v, out)


def _pick(d, pat, skip=None):
    for k, v in d.items():
        if v in (None, "", []) or isinstance(v, (dict, list)):
            continue
        if re.search(pat, k, re.I) and not (skip and re.search(skip, k, re.I)):
            return str(v).strip()
    return None


def _agency_from(d):
    name = _pick(d, r"inst.?name|agency.?name|company.?name|business.?name|^name$|organi[sz]ation|^title$", r"user|first|last|contact|county|country")
    if not name or len(name) < 4:
        return None
    exp = _pick(d, r"expir|valid.?(to|until|till)|end.?date")
    status = (_pick(d, r"status|state") or "").lower()
    expd = find_date(exp, near=r"") if exp else None
    pending = bool(re.search(r"pend|review|verif(y|ication)|process", status)) and not re.search(r"approved|active|valid|licen[cs]ed", status)
    bad = bool(re.search(r"revok|suspend|expired|reject|cancel|inactive", status))
    if expd and expd < dt.date.today():
        bad = True
    return {
        "id": hashlib.sha1(name.lower().encode()).hexdigest()[:10],
        "name": name,
        "licence": _pick(d, r"licen[cs]e.?(no|num|code)?$|licen[cs]e.?number|reg.*(no|num)|cert.*(no|num)", r"date|expir|status|type"),
        "status": "expired" if bad else ("pending" if pending else "valid"),
        "expires": expd.isoformat() if expd else None,
        "email": _pick(d, r"e.?mail"),
        "phone": _pick(d, r"phone|mobile|tel"),
        "office": _pick(d, r"county|town|city|location|address|physical"),
        "service": _pick(d, r"service|category|type", r"id$"),
        "website": _pick(d, r"web|site|url", r"logo|image|photo|doc|file"),
    }


def nea_agencies(url):
    """Copy NEA's list of registered agencies. NEA's site is an app that loads the list
    from a hidden data feed, so this opens it in a browser and reads that feed."""
    from playwright.sync_api import sync_playwright
    dbg = ROOT / "updater" / "debug"
    dbg.mkdir(exist_ok=True)
    feeds, log = [], []

    def grab(resp):
        try:
            if "json" not in (resp.headers.get("content-type") or ""):
                return
            data = resp.json()
            lists = []
            _dict_lists(data, lists)
            log.append(f"{resp.status} {resp.url} lists={[len(x) for x in lists]} keys={list(lists[0][0].keys())[:25] if lists else ''}")
            if "neaims.go.ke" in resp.url and "agenc" in resp.url.lower():
                feeds.extend((resp.url, x) for x in lists)
        except Exception:
            pass

    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(user_agent=UA["User-Agent"], viewport={"width": 1280, "height": 900})
        pg.on("response", grab)
        try:
            pg.goto(url, wait_until="networkidle", timeout=120_000)
            pg.wait_for_timeout(6000)
            for i in range(120):  # follow the pages of the list
                before = len(feeds)
                nxt = pg.locator("button[aria-label*='next' i], a[aria-label*='next' i], button:has-text('Next'), li.next a, .pagination-next, button:has-text('›'), button:has-text('>')").first
                if not nxt.count() or not nxt.is_visible() or not nxt.is_enabled():
                    break
                try:
                    nxt.click(timeout=8000)
                    pg.wait_for_load_state("networkidle", timeout=30_000)
                    pg.wait_for_timeout(1200)
                except Exception:
                    break
                if len(feeds) == before:
                    break
            try:  # NEA's second tab lists agencies whose licence is not valid
                tab = pg.get_by_text(re.compile(r"invalid licen", re.I)).first
                if tab.count():
                    tab.click(timeout=8000)
                    pg.wait_for_load_state("networkidle", timeout=30_000)
                    pg.wait_for_timeout(3000)
            except Exception as e:
                log.append(f"invalid tab: {e!r}"[:200])
            pg.screenshot(path=str(dbg / "nea.png"))
            (dbg / "nea.html").write_text(pg.content()[:400_000])
            text = pg.inner_text("body")
        except Exception as e:
            (dbg / "nea_error.txt").write_text(repr(e))
            text = ""
        b.close()
    (dbg / "nea_info.txt").write_text(f"url: {url}\nfeeds: {len(feeds)}\n" + "\n".join(log[:80]) + "\n\nPAGE TEXT:\n" + text[:6000])
    stats = sorted({str(_pick(d, r"status") or "") for _, lst in feeds for d in lst})
    with open(dbg / "nea_info.txt", "a") as f:
        f.write("\n\nSTATUS VALUES: " + ", ".join(stats) + "\nSAMPLE: " + (json.dumps(feeds[0][1][:3], ensure_ascii=False) if feeds else ""))
    free = {"gmail.com", "yahoo.com", "yahoo.co.uk", "outlook.com", "hotmail.com", "ymail.com", "icloud.com", "live.com", "aol.com", "mail.com", "protonmail.com"}
    agencies, seen = [], {}
    for src, lst in sorted(feeds, key=lambda f: "invalid" in f[0].lower()):  # registered list first
        for d in lst:
            ag = _agency_from(d)
            if not ag:
                continue
            if re.search(r"invalid|expired|revoked", src, re.I) or re.search(r"invalid|revok|suspend|expired", str(_pick(d, r"status") or ""), re.I):
                ag["status"] = "expired"
            if not ag["website"] and ag["email"] and "@" in ag["email"]:
                dom = ag["email"].split("@")[-1].split("/")[0].strip().lower()
                if dom not in free and "." in dom:
                    ag["website"] = dom
            k = ag["name"].lower()
            if k in seen:
                continue
            seen[k] = 1
            agencies.append(ag)
    return agencies


SOCIAL = {
    "facebook": r"facebook\.com/(?!sharer|share|plugins|dialog|tr\b|\d{4}/fbml)[A-Za-z0-9_.\-/]+",
    "instagram": r"instagram\.com/(?!p/|share)[A-Za-z0-9_.\-]+",
    "tiktok": r"tiktok\.com/@[A-Za-z0-9_.\-]+",
    "x": r"(?:twitter|x)\.com/(?!intent|share|home)[A-Za-z0-9_]+",
    "linkedin": r"linkedin\.com/(?:company|in)/[A-Za-z0-9_\-%]+",
    "youtube": r"youtube\.com/(?:@|channel/|c/|user/)[A-Za-z0-9_\-]+",
    "whatsapp": r"(?:wa\.me|api\.whatsapp\.com/send)[^\s\"'<>]*",
}


def find_socials(website):
    """Read an agency's own website and pick out the links to its social media pages."""
    url = website if website.startswith("http") else "https://" + website
    html = get(url).text
    found = {}
    for name, pat in SOCIAL.items():
        m = re.search(r"https?://(?:www\.|m\.|web\.)?" + pat, html, re.I)
        if m:
            found[name] = m.group(0).rstrip("/\\\"'")
    return found


def add_socials(agencies, old_list):
    """Keep last week's social links; refresh a few agencies each day so every site is checked about once a week."""
    old = {a.get("id"): a for a in old_list}
    for a in old_list:  # drop links that are not real pages
        a["socials"] = {k: v for k, v in (a.get("socials") or {}).items() if not re.search(r"/\d{4}/fbml|/sharer|/plugins/", v)}
    todo = []
    for a in agencies:
        prev = old.get(a["id"], {})
        a.setdefault("website", prev.get("website"))
        a["socials"] = prev.get("socials", {})
        a["socials_checked"] = prev.get("socials_checked")
        a["jobs_checked"] = prev.get("jobs_checked")
        if a.get("website") and (not a["socials_checked"] or (TODAY - dt.date.fromisoformat(a["socials_checked"])).days >= 7):
            todo.append(a)
    done = 0
    for a in todo[:80]:
        try:
            a["socials"] = find_socials(a["website"])
            done += 1
        except Exception:
            pass
        a["socials_checked"] = TODAY.isoformat()
    log(f"Agency websites checked for social links today: {done} of {len(todo)} due")


# ---------- Jobs on licensed agencies' own websites ----------
TITLE_WORDS = re.compile(r"\b(officer|manager|driver|nurse|chef|cook|assistant|engineer|accountant|clerk|attendant|technician|teacher|cleaner|guard|security|waiter|waitress|operator|supervisor|mechanic|electrician|housekeeper|housekeeping|receptionist|caregiver|carer|care giver|plumber|welder|mason|carpenter|painter|cashier|salesman|saleswoman|sales|barista|bartender|butcher|baker|tailor|farm|labourer|laborer|helper|maid|housemaid|nanny|steward|porter|loader|packer|fitter|rider|courier|storekeeper|warehouse|forklift|beautician|therapist|hairdresser|barber|tiler|scaffolder|plasterer|worker|staff)(?:s|es)?\b", re.I)
JOB_PAGE = re.compile(r"job|vacanc|career|opening|recruit|opportunit|position|hiring|abroad|overseas", re.I)
COUNTRIES = ["Saudi Arabia", "Qatar", "United Arab Emirates", "UAE", "Dubai", "Abu Dhabi", "Sharjah", "Oman", "Kuwait", "Bahrain", "Jordan", "Lebanon", "Iraq", "Israel", "Turkey", "Poland", "Germany", "Romania", "Croatia", "Serbia", "Malta", "Cyprus", "Greece", "Italy", "Portugal", "Lithuania", "Latvia", "Czech", "Slovakia", "Hungary", "Bulgaria", "Netherlands", "Belgium", "France", "Spain", "Ireland", "United Kingdom", "UK", "Canada", "USA", "United States", "Australia", "New Zealand", "Japan", "South Korea", "Singapore", "Malaysia", "China", "Russia", "Kenya"]
CTRY = re.compile(r"\b(" + "|".join(re.escape(c) for c in COUNTRIES) + r")\b", re.I)
PAY = re.compile(r"(KSH|KES|AED|QAR|SAR|OMR|KWD|BHD|USD|EUR|GBP|PLN|\$|£|€)\.?\s?([\d,]{3,})|([\d,]{3,})\s?(KSH|KES|AED|QAR|SAR|OMR|KWD|BHD|USD|EUR|GBP|PLN)", re.I)
NOT_TITLE = re.compile(r"^(home|about|contact|services|our |we |the |apply|login|register|read more|view|click|learn|get |how |why |what |who |faq|blog|news|gallery|testimonial|subscribe|copyright|privacy|terms)|@|https?:|\d{4}\s*©", re.I)


def _norm_country(c):
    c = c.strip()
    m = {"uae": "United Arab Emirates", "dubai": "United Arab Emirates", "abu dhabi": "United Arab Emirates", "sharjah": "United Arab Emirates", "uk": "United Kingdom", "usa": "United States"}
    return m.get(c.lower(), c.title() if c.islower() or c.isupper() else c)


def site_jobs(agency):
    """Read an agency's own website and list the job adverts it shows."""
    base = agency["website"] if agency["website"].startswith("http") else "https://" + agency["website"]
    home = get(base)
    host = urlparse(home.url).netloc
    soup = BeautifulSoup(home.text, "html.parser")
    pages = [home.url]
    for a in soup.find_all("a", href=True):
        u = urljoin(home.url, a["href"]).split("#")[0]
        if urlparse(u).netloc == host and JOB_PAGE.search(a.get_text(" ", strip=True) + " " + urlparse(u).path) and u not in pages and not u.lower().endswith((".jpg", ".png", ".pdf")):
            pages.append(u)
        if len(pages) >= 5:
            break
    out, seen = [], set()
    for i, url in enumerate(pages):
        try:
            html = home.text if i == 0 else get(url).text
        except Exception:
            continue
        sp = BeautifulSoup(html, "html.parser")
        for t in sp(["script", "style", "nav", "header", "footer", "noscript", "form"]):
            t.decompose()
        is_jobs_page = bool(JOB_PAGE.search(url + " " + (sp.title.get_text() if sp.title else "")))
        for el in sp.find_all(["h1", "h2", "h3", "h4", "h5", "strong", "b", "li", "td", "a", "p"]):
            txt = " ".join(el.get_text(" ", strip=True).split())
            if not (4 <= len(txt) <= 70) or len(txt.split()) > 9 or NOT_TITLE.search(txt) or not TITLE_WORDS.search(txt):
                continue
            box = el
            for _ in range(3):  # widen to the job's own block, but never into the next job
                p = box.parent
                if p is None or len(p.get_text(" ", strip=True)) > 600:
                    break
                heads = [h for h in p.find_all(["h1", "h2", "h3", "h4", "h5", "strong", "b"]) if TITLE_WORDS.search(h.get_text(" ", strip=True))]
                if len(heads) > 1:
                    break
                box = p
            near = " ".join(box.get_text(" ", strip=True).split())[:600]
            ctry = CTRY.search(txt) or CTRY.search(near)
            if not ctry and not is_jobs_page:
                continue
            title = re.sub(r"\s*[-–|:]\s*(in\s+)?(" + "|".join(re.escape(c) for c in COUNTRIES) + r")\b.*$", "", txt, flags=re.I).strip(" -–:|")
            title = re.sub(r"^\d+\s*[.)]\s*", "", title)
            if len(title) < 4:
                continue
            country = _norm_country(ctry.group(1)) if ctry else ""
            if country == "Kenya":
                continue
            key = (title.lower(), country)
            if key in seen:
                continue
            seen.add(key)
            cd = find_date(near) if re.search(r"clos|deadline|apply (by|before)|not later than|on or before", near, re.I) else None
            if cd and cd < TODAY:
                continue
            closes = cd.isoformat() if cd else None
            pm = PAY.search(near)
            cur, amt = ((pm.group(1), pm.group(2)) if pm and pm.group(1) else (pm.group(4), pm.group(3)) if pm else (None, None))
            out.append({
                "id": hashlib.sha1((agency["id"] + title.lower() + country).encode()).hexdigest()[:12],
                "type": "overseas", "title": title[:80], "agency": agency["id"], "org": agency["name"], "country": country,
                "closes": closes, "pay": int(amt.replace(",", "")) if amt else None, "currency": (cur or "").upper().replace("$", "USD").replace("£", "GBP").replace("€", "EUR") or None,
                "url": url, "source": host, "from_site": True,
                "details": "Found on the agency's own website. Contact the agency to confirm the job is still open and what it costs you.",
            })
            if len(out) >= 15:
                return out
    return out


CLEAN = [r"^job description\s*[:–\-]\s*", r"^(urgent(ly)?|now hiring|hiring|wanted|vacancy|vacancies)\s*[:–\-!]*\s*", r"\b(interviews?|recruitment)\s+(on-?going|ongoing)\b.*$", r"\bcall us\b.*$", r"\bfree training.*$", r"^(security|service|construction|hospitality|health ?care|domestic) industry\s+(?=\S)", r"\s*[-–|:]\s*$"]


def clean_site_jobs(jobs):
    """Keep only overseas jobs with a country, tidy their titles and drop repeats."""
    out = []
    for j in jobs:
        if not j.get("country") or j["country"] == "Kenya":
            continue
        t = j["title"]
        for p in CLEAN:
            t = re.sub(p, "", t, flags=re.I).strip(" -–:|!,")
        t = re.sub(r"\s+(in\s+)?\b(" + "|".join(re.escape(c) for c in COUNTRIES) + r")\b\s*$", "", t, flags=re.I).strip(" -–:|")
        words = t.split()
        if len(words) >= 2 and len(words) % 2 == 0 and words[:len(words)//2] == words[len(words)//2:]:
            t = " ".join(words[:len(words)//2])  # "Domestic Workers Domestic Workers"
        t = re.sub(r"\s*[x×]\s*\d+\s*$", "", t, flags=re.I).strip()
        if re.match(r"^[A-Z][a-z]+ [A-Z][a-z]+\s*[-–,]", t):  # "Jane Doe - Waitress" is a testimonial with a person's name
            continue
        if re.match(r"^\w+ing\b", t, re.I) and not re.match(r"^(housekeeping|catering|cleaning|nursing|building|marketing|accounting|engineering|plumbing|welding|painting|driving|banking|farming|tiling)\b", t, re.I):
            continue
        if re.search(r"\b(kenyan|migrant|destined|we |our |you |testimonial|success|story|client)\b", t, re.I) or t.endswith((" for", " to", " and", " of", " in")):
            continue
        if re.match(r"^(experience|requirement|must|minimum|age|salary|duties|qualification|benefit|contract|working|free|good|able|ability)\b", t, re.I) or "(" in t and "preferred" in t.lower():
            continue
        if len(t) < 4 or not TITLE_WORDS.search(t):
            continue
        out.append(dict(j, title=t))
    out.sort(key=lambda j: len(j["title"]))
    keep = []
    for j in out:  # drop a longer title that repeats a shorter one from the same agency and country
        k = j["title"].lower()
        if any(x["agency"] == j["agency"] and x["country"] == j["country"] and (x["title"].lower() in k or k in x["title"].lower()) for x in keep):
            continue
        keep.append(j)
    return keep


def agency_site_jobs(agencies, old_jobs, budget_s=600):
    """Check licensed agencies' websites for job adverts, a share each day so each site is read every 3 days."""
    import time
    valid = {a["id"]: a for a in agencies if a.get("status") == "valid" and a.get("website")}
    prev = [j for j in old_jobs if j.get("from_site") and j.get("agency") in valid]
    by_ag = {}
    for j in prev:
        by_ag.setdefault(j["agency"], []).append(j)
    old_ag = {a["id"]: a for a in read_json(DATA / "agencies.json", {"agencies": []}).get("agencies", [])}
    due = []
    for a in valid.values():
        last = a.get("jobs_checked") or old_ag.get(a["id"], {}).get("jobs_checked")
        a["jobs_checked"] = last
        if not last or (TODAY - dt.date.fromisoformat(last)).days >= 3:
            due.append(a)
    start, done, found = time.time(), 0, 0
    for a in due:
        if time.time() - start > budget_s:
            break
        try:
            js = site_jobs(a)
            old_ids = {j["id"]: j for j in by_ag.get(a["id"], [])}
            for j in js:
                j["posted"] = old_ids[j["id"]]["posted"] if j["id"] in old_ids else TODAY.isoformat()
            by_ag[a["id"]] = js
            found += len(js)
            done += 1
        except Exception:
            pass
        a["jobs_checked"] = TODAY.isoformat()
    jobs = clean_site_jobs([j for js in by_ag.values() for j in js])
    log(f"Agency websites read for jobs today: {done} of {len(due)} due, {found} adverts found; {len(jobs)} agency-website jobs in app")
    return jobs


# ---------- Embassy jobs in Kenya ----------
EMB_WORDS = re.compile(r"vacanc|job opening|we are hiring|is (currently )?looking for|recruit|position of|\b(officer|assistant|driver|manager|specialist|clerk|cleaner|adviser|advisor|coordinator|technician|engineer|nurse|guard|librarian|analyst|receptionist|secretary|translator|interpreter|accountant|gardener|cook|chauffeur|mechanic|electrician|plumber|carpenter|supervisor|head of|intern|economist|consultant)\b", re.I)
EMB_SKIP = re.compile(r"filter has|open vacanc|suggested sections|internal applicants only|efms only|usefms|speech|statement|press release|forum|minister|ambassador (visit|meets|attend)|secretary-general|celebrat|conference|workshop|webinar|^(home|jobs?|careers?|vacancies|job vacancies|job openings|job opportunities|current vacancies|current opportunities|search vacancies|view all jobs|apply|search|login|sign in|register|menu|contact|about|read more|more|next|previous|back)$|cookie|privacy|newsletter|subscribe|visa|passport|consular services|tender|scholarship|\bgrant", re.I)


def embassy_jobs(embs, budget_s=420):
    import time
    from playwright.sync_api import sync_playwright
    out, logs, start = [], [], time.time()
    yr = TODAY.year
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(user_agent=UA["User-Agent"])
        for e in embs:
            found, tried = 0, []
            for url in e["pages"]:
                if time.time() - start > budget_s:
                    break
                try:
                    pg.goto(url, wait_until="networkidle", timeout=60_000)
                    pg.wait_for_timeout(2500)
                    if e.get("click"):  # some job boards open on a home page first
                        try:
                            pg.get_by_role("link", name=re.compile(e["click"], re.I)).first.click(timeout=15_000)
                            pg.wait_for_load_state("networkidle", timeout=60_000)
                            pg.wait_for_timeout(2000)
                        except Exception as ex:
                            tried.append(f"click failed {ex.__class__.__name__}")
                    if e.get("search"):
                        try:
                            box = pg.locator("input[type=search], input[type=text]").first
                            box.fill(e["search"], timeout=10_000)
                            box.press("Enter")
                            pg.wait_for_load_state("networkidle", timeout=60_000)
                            pg.wait_for_timeout(2500)
                        except Exception as ex:
                            tried.append(f"search failed {ex.__class__.__name__}")
                    html, final = pg.content(), pg.url
                except Exception as ex:
                    tried.append(f"{url} FAIL {ex.__class__.__name__}")
                    continue
                sp = BeautifulSoup(html, "html.parser")
                for t in sp(["script", "style", "nav", "footer", "noscript"]):
                    t.decompose()
                n0 = found
                for el in sp.find_all(["a", "h2", "h3", "h4", "li", "td", "strong"]):
                    txt = " ".join(el.get_text(" ", strip=True).split())
                    if not (6 <= len(txt) <= 140) or EMB_SKIP.search(txt) or not EMB_WORDS.search(txt):
                        continue
                    box = el
                    for _ in range(3):  # widen to this advert's block, never into the next advert
                        q = box.parent
                        if q is None or len(q.get_text(" ", strip=True)) > 700:
                            break
                        if len([h for h in q.find_all(["a", "h2", "h3", "h4", "strong"]) if EMB_WORDS.search(h.get_text(" ", strip=True)) and not EMB_SKIP.search(h.get_text(" ", strip=True))]) > 2:
                            break
                        box = q
                    near = " ".join(box.get_text(" ", strip=True).split())[:700]
                    if e.get("must") and not re.search(e["must"], near, re.I):
                        continue
                    years = [int(y) for y in re.findall(r"\b(20[12]\d)\b", near)]
                    if years and max(years) < yr - (1 if TODAY.month == 1 else 0):
                        continue  # an old advert
                    cd = find_date(near) if re.search(r"clos|deadline|apply (by|before)|not later than|on or before|until|expires", near, re.I) else None
                    if cd and cd < TODAY:
                        continue
                    a = el if el.name == "a" else el.find("a", href=True) or el.find_parent("a")
                    link = urljoin(final, a["href"]) if a is not None and a.get("href") and not a["href"].startswith(("javascript", "mailto", "#")) else final
                    if "_ref=" in link or "jsessionid" in link.lower():
                        link = e.get("home", final)  # session links stop working: send people to the official jobs page
                    title = re.sub(r"^(job opening|vacancy|vacancies|job vacancy|we are hiring)\s*[:\-–]\s*", "", txt, flags=re.I)
                    title = re.sub(r"^the embassy of .{3,60}? (in nairobi )?is (currently )?looking for an? ", "", title, flags=re.I).strip(" -–:")
                    title = re.sub(r"\s*\((male|female|m/f|f/m|male/female)\)\s*", " ", title, flags=re.I).strip()
                    title = re.sub(r"\s+\d{3,5}\s+[PGD]\d{1,2}\b.*$", "", title).strip()  # "Health Economist 3143 P2 Ethiopia 12/14/26 ..."
                    if len(title) < 5 or any(j["org"] == e["name"] and (j["title"].lower() == title.lower() or title.lower() in j["title"].lower() or j["title"].lower() in title.lower()) for j in out):
                        continue
                    jid = hashlib.sha1((e["name"] + title.lower()).encode()).hexdigest()[:12]
                    if any(j["id"] == jid for j in out):
                        continue
                    out.append({"id": jid, "type": "embassy", "cat": "embassy", "title": title[:110], "org": e["name"], "county": None if e.get("location") else "Nairobi", "location": e.get("location", "Nairobi"),
                                "embassy_country": e["country"], "closes": cd.isoformat() if cd else None, "url": link, "source": urlparse(final).netloc})
                    found += 1
                    if found >= e.get("max", 20):
                        break
                tried.append(f"{url} -> {found - n0}")
                if found == n0:
                    try:
                        d = ROOT / "updater" / "debug"; d.mkdir(exist_ok=True)
                        (d / ("emb_" + re.sub(r"\W+", "_", e["name"])[:30] + ".txt")).write_text(final + "\n\n" + " | ".join(" ".join(x.get_text(" ", strip=True).split())[:120] for x in sp.find_all(["a", "h2", "h3", "h4", "li", "td"]))[:60000])
                    except Exception:
                        pass
            logs.append(f"   {e['name']}: {found} jobs ({'; '.join(tried)[:220]})")
        b.close()
    log(f"Embassy jobs: {len(out)}")
    for l in logs:
        log(l)
    return out


# ---------- All 47 counties: find each county's jobs page by itself ----------
JOBLINK = re.compile(r"career|vacanc|\bjobs?\b|recruit|employment|opportunit|advert|cpsb|public service board|internship", re.I)
JOBLINK_BAD = re.compile(r"tender|procure|bid|supplier|budget|bill|act\b|policy|gazette|news|event|gallery|\.jpg|\.png|facebook|twitter|youtube|instagram|mailto|tel:", re.I)


def find_county_pages(c):
    """Open the county (or ministry) website and return the pages that list its job adverts."""
    tried = []
    for d in c["domains"]:
        opened = False
        for base in (f"https://{d}", f"https://www.{d}", f"http://{d}", f"https://cpsb.{d}", f"https://psb.{d}", f"https://recruitment.{d}", f"https://careers.{d}"):
            if opened and not re.search(r"//(cpsb|psb|recruitment|careers)\.", base):
                continue  # main site already read: only try job subdomains
            try:
                r = get(base, timeout=15)
            except Exception as e:
                tried.append(f"{base} x")
                continue
            soup = BeautifulSoup(r.text, "html.parser")
            cands = []
            for a in soup.find_all("a", href=True):
                u = urljoin(r.url, a["href"]).split("#")[0]
                txt = " ".join(a.get_text(" ", strip=True).split())
                host = urlparse(u).netloc
                ats_host = c.get("type") == "private" and re.search(r"myworkdayjobs\.com|successfactors|taleo\.net|smartrecruiters\.com|greenhouse\.io|lever\.co|bamboohr\.com|oraclecloud\.com|zohorecruit|breezy\.hr|workable\.com|recruitee\.com|teamtailor\.com", host)
                if not (ats_host or host.endswith(".go.ke") or host.endswith(d.split("/")[0]) or host.endswith(".co.ke") or host.endswith(".or.ke") or host.endswith(".ac.ke")) or u.lower().endswith((".pdf", ".doc", ".docx")):
                    continue
                blob = txt + " " + urlparse(u).path
                if JOBLINK.search(blob) and not JOBLINK_BAD.search(blob) and u not in cands:
                    score = (3 if re.search(r"vacanc|career|jobs|recruit", txt, re.I) else 0) + (2 if "cpsb" in host or "recruit" in host else 0)
                    cands.append((score, u))
            cands = [u for _, u in sorted(cands, key=lambda x: -x[0])][:5]
            good = []
            for u in cands:
                try:
                    n = len(collect({"name": c.get("name") or c["county"] + " County", "type": c.get("type", "county"), "county": c.get("county"), "url": u, "auto": True}))
                except Exception:
                    n = 0
                if n:
                    good.append((n, u))
            if not cands and base.count("/") == 2 and urlparse(r.url).netloc.split(".")[0] in ("cpsb", "psb", "recruitment", "careers"):
                try:  # a job subdomain is itself the list of jobs
                    if collect({"name": c.get("name") or c["county"] + " County", "type": c.get("type", "county"), "county": c.get("county"), "url": r.url, "auto": True}):
                        good.append((1, r.url))
                except Exception:
                    pass
            if good:
                return [u for _, u in sorted(good, key=lambda x: -x[0])[:2]], tried + [f"{base} ok"]
            tried.append(f"{base} {len(cands)} links, no jobs")
            opened = True
    return [], tried


def county_sources(cfg, budget_s=900):
    """Every county as a source. Found pages are remembered and looked for again each week."""
    import time
    memo_p = HERE / "county_pages.json"
    memo = read_json(memo_p, {})
    known = {s.get("county") for s in cfg["sources"] if s.get("type") == "county"}
    out, start, notes = [], time.time(), []
    for c in cfg.get("counties", []):
        if c["county"] in known:
            continue
        m = memo.get(c["county"], {})
        fresh = m.get("checked") and (TODAY - dt.date.fromisoformat(m["checked"])).days < (7 if m.get("pages") else 3)
        if not fresh and time.time() - start < budget_s:
            pages, tried = find_county_pages(c)
            m = {"pages": pages, "checked": TODAY.isoformat(), "tried": tried[-4:]}
            memo[c["county"]] = m
            notes.append(f"   {c['county']}: {len(pages)} job pages found" + ("" if pages else f" ({'; '.join(tried[-2:])[:120]})"))
        for u in m.get("pages", []):
            out.append({"name": f"{c['county']} County Government", "type": "county", "county": c["county"], "url": u, "auto": True})
    memo_p.write_text(json.dumps(memo, ensure_ascii=False, indent=1), encoding="utf-8")
    have = sum(1 for v in memo.values() if v.get("pages"))
    log(f"Counties with a jobs page: {have + len(known)} of 47")
    for n in notes:
        log(n)
    return out



def body_sources(cfg, budget_s=900):
    """Ministries, commissions and state corporations: same as counties."""
    import time
    memo_p = HERE / "body_pages.json"
    memo = read_json(memo_p, {})
    out, start, notes = [], time.time(), []
    for c in cfg.get("bodies", []):
        m = memo.get(c["name"], {})
        fresh = m.get("checked") and (TODAY - dt.date.fromisoformat(m["checked"])).days < (7 if m.get("pages") else 3)
        if not fresh and time.time() - start < budget_s:
            pages, tried = find_county_pages(c)
            m = {"pages": pages, "checked": TODAY.isoformat(), "tried": tried[-4:]}
            memo[c["name"]] = m
            notes.append(f"   {c['name']}: {len(pages)} job pages found")
        for u in m.get("pages", []):
            out.append({"name": c["name"], "type": c["type"], "url": u, "auto": True})
    memo_p.write_text(json.dumps(memo, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"Ministries and state corporations with a jobs page: {sum(1 for v in memo.values() if v.get('pages'))} of {len(cfg.get('bodies', []))}")
    for n in notes:
        log(n)
    return out



def company_sources(cfg, budget_s=900):
    """Big Kenyan employers: find each company's careers page by itself."""
    import time
    memo_p = HERE / "company_pages.json"
    memo = read_json(memo_p, {})
    out, start, notes = [], time.time(), []
    for c in cfg.get("companies", []):
        m = memo.get(c["name"], {})
        fresh = m.get("checked") and (TODAY - dt.date.fromisoformat(m["checked"])).days < (7 if m.get("pages") else 3)
        if not fresh and time.time() - start < budget_s:
            pages, tried = find_county_pages(dict(c, type="private"))
            m = {"pages": pages, "checked": TODAY.isoformat(), "tried": tried[-4:]}
            memo[c["name"]] = m
            notes.append(f"   {c['name']}: {len(pages)} job pages found")
        for u in m.get("pages", []):
            out.append({"name": c["name"], "type": "private", "sector": c["sector"], "url": u, "auto": True})
    memo_p.write_text(json.dumps(memo, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"Companies with a careers page: {sum(1 for v in memo.values() if v.get('pages'))} of {len(cfg.get('companies', []))}")
    for n in notes:
        log(n)
    return out


def main():
    cfg = read_json(HERE / "sources.json", {"sources": []})
    old = read_json(DATA / "jobs.json", {"jobs": []})
    old_jobs = [] if old.get("sample") else old.get("jobs", [])
    old_by_id = {j["id"]: j for j in old_jobs}
    jobs, ok_sources = {}, set()

    try:
        extra = county_sources(cfg)
    except Exception as e:
        extra = []
        log(f"FAIL county search: {e.__class__.__name__}: {str(e)[:120]}")
    try:
        extra += body_sources(cfg)
    except Exception as e:
        log(f"FAIL ministry search: {e.__class__.__name__}: {str(e)[:120]}")
    try:
        extra += company_sources(cfg)
    except Exception as e:
        log(f"FAIL company search: {e.__class__.__name__}: {str(e)[:120]}")
    for s in cfg["sources"] + extra:
        try:
            found = collect(s)
            if not found and not s.get("auto") and any(j.get("org") == s["name"] for j in old_jobs):
                raise RuntimeError("0 adverts today but some yesterday, kept yesterday's")
            ok_sources.add(s["name"])
            for j in found:
                prev = old_by_id.get(j["id"])
                j["posted"] = prev["posted"] if prev else TODAY.isoformat()
                jobs[j["id"]] = j
            log(f"OK   {s['name']}: {len(found)} adverts")
        except Exception as e:
            log(f"FAIL {s['name']}: {e.__class__.__name__}: {str(e)[:120]}")

    # Keep jobs from sources that failed today, so the app never empties.
    for j in old_jobs:
        auto_org = j.get("auto") or j["org"].endswith("County Government") or j["org"] in {b["name"] for b in cfg.get("bodies", [])}
        if j.get("type") in ("national", "county", "state") and not auto_org and j["org"] not in ok_sources and j["id"] not in jobs:
            jobs[j["id"]] = j

    # Jobs you approved by hand: overseas (licensed agencies) and private/NGO.
    for j in read_json(HERE / "approved_jobs.json", {"jobs": []}).get("jobs", []):
        if str(j.get("title", "")).upper().startswith("EXAMPLE"):
            continue
        j = dict(j, type=j.get("type") or "overseas")
        j.setdefault("id", hashlib.sha1((j.get("title", "") + j.get("agency", "") + j.get("posted", "")).encode()).hexdigest()[:12])
        j.setdefault("posted", TODAY.isoformat())
        jobs[j["id"]] = j

    def keep(j):
        if j.get("closes"):
            return dt.date.fromisoformat(j["closes"]) >= TODAY - dt.timedelta(days=KEEP_CLOSED_DAYS)
        return dt.date.fromisoformat(j["posted"]) >= TODAY - dt.timedelta(days=KEEP_UNDATED_DAYS)

    final = sorted((j for j in jobs.values() if keep(j)), key=lambda j: j["posted"], reverse=True)
    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    if final or not old.get("sample"):
        (DATA / "jobs.json").write_text(json.dumps({"updated": now, "jobs": final}, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"Jobs in app: {len(final)}")

    try:
        ag = nea_agencies(cfg["nea_agency_list"])
        if len(ag) >= 20:
            old_ag = read_json(DATA / "agencies.json", {"agencies": []})
            add_socials(ag, [] if old_ag.get("sample") else old_ag.get("agencies", []))  # a sensible list; otherwise keep yesterday's
            (DATA / "agencies.json").write_text(json.dumps({"updated": now, "agencies": ag}, ensure_ascii=False, indent=1), encoding="utf-8")
            log(f"OK   NEA agency list: {len(ag)} agencies")
        else:
            log(f"FAIL NEA agency list: only {len(ag)} rows read, kept the last good list")
    except Exception as e:
        log(f"FAIL NEA agency list: {e.__class__.__name__}: {str(e)[:120]}")

    try:  # jobs on licensed agencies' own websites
        ag_now = read_json(DATA / "agencies.json", {"agencies": []})
        site = agency_site_jobs(ag_now.get("agencies", []), old_jobs)
        cur = read_json(DATA / "jobs.json", {"jobs": []})
        keep_ids = {j["id"] for j in site}
        merged = [j for j in cur.get("jobs", []) if not j.get("from_site")] + [j for j in site if j["id"] in keep_ids]
        (DATA / "jobs.json").write_text(json.dumps({"updated": now, "jobs": merged}, ensure_ascii=False, indent=1), encoding="utf-8")
        (DATA / "agencies.json").write_text(json.dumps(ag_now, ensure_ascii=False, indent=1), encoding="utf-8")
        log(f"Jobs in app with agency websites: {len(merged)}")
    except Exception as e:
        log(f"FAIL agency website jobs: {e.__class__.__name__}: {str(e)[:120]}")

    try:  # embassy jobs in Kenya
        old_emb = [j for j in old_jobs if j.get("type") == "embassy"]
        emb = embassy_jobs(cfg.get("embassies", []))
        prev = {j["id"]: j for j in old_emb}
        for j in emb:
            j["posted"] = prev[j["id"]]["posted"] if j["id"] in prev else TODAY.isoformat()
        if not emb and old_emb:
            emb = [j for j in old_emb if not j.get("closes") or j["closes"] >= TODAY.isoformat()]
            log("   no embassy jobs read today: kept yesterday's")
        cur = read_json(DATA / "jobs.json", {"jobs": []})
        merged = [j for j in cur.get("jobs", []) if j.get("type") != "embassy"] + emb
        (DATA / "jobs.json").write_text(json.dumps({"updated": now, "jobs": merged}, ensure_ascii=False, indent=1), encoding="utf-8")
    except Exception as e:
        log(f"FAIL embassy jobs: {e.__class__.__name__}: {str(e)[:120]}")

    wk = read_json(HERE / "workers_approved.json", {"workers": []}).get("workers", [])
    (DATA / "workers.json").write_text(json.dumps({"updated": now, "workers": wk}, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"Worker profiles: {len(wk)}")

    (HERE / "last_run.txt").write_text(f"Run on {now}\n" + "\n".join(report) + "\n", encoding="utf-8")
    if not ok_sources:
        sys.exit(1)  # makes GitHub email you that every source failed


if __name__ == "__main__":
    main()
