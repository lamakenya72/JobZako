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


def get(url, **kw):
    r = requests.get(url, headers=UA, timeout=40, **kw)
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
        if urlparse(href).netloc not in (host, "") and not urlparse(href).netloc.endswith(".go.ke"):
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
        jobs.append({
            "id": hashlib.sha1(href.encode()).hexdigest()[:12],
            "type": source["type"],
            "title": text,
            "org": source["name"],
            "county": source.get("county"),
            "url": href,
            "source": host,
            "closes": closes.isoformat() if closes else None,
        })
    return jobs


def nea_agencies(url):
    """Copy NEA's agency list. The page needs a browser, so this uses Playwright."""
    from playwright.sync_api import sync_playwright
    rows = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(user_agent=UA["User-Agent"])
        dbg = ROOT / "updater" / "debug"
        dbg.mkdir(exist_ok=True)
        try:
            pg.goto(url, wait_until="networkidle", timeout=120_000)
        except Exception as e:
            (dbg / "nea_error.txt").write_text(repr(e))
            raise
        try:  # keep a copy of what NEA's page looks like, to fix this reader
            (dbg / "nea.html").write_text(pg.content()[:400_000])
            pg.screenshot(path=str(dbg / "nea.png"), full_page=False)
            (dbg / "nea_info.txt").write_text(f"url: {pg.url}\ntitle: {pg.title()}\ntables: {pg.locator('table').count()}\nrows: {pg.locator('table tr').count()}\n")
        except Exception as e:
            (dbg / "nea_error.txt").write_text(repr(e))
        for _ in range(60):  # follow up to 60 pages of the table
            data = pg.evaluate("""() => [...document.querySelectorAll('table tr')].map(tr => ({
                cells: [...tr.querySelectorAll('td')].map(td => td.innerText.trim()),
                color: getComputedStyle(tr.querySelector('td') || tr).color }))""")
            rows += [r for r in data if len(r["cells"]) >= 2]
            nxt = pg.locator("a:has-text('Next'), a:has-text('>'), input[value='Next']").first
            if not nxt.count() or not nxt.is_visible():
                break
            before = pg.content()
            try:
                nxt.click(timeout=10_000)
                pg.wait_for_load_state("networkidle", timeout=60_000)
            except Exception:
                break
            if pg.content() == before:
                break
        b.close()
    agencies, seen = [], set()
    for r in rows:
        cells = [c for c in r["cells"] if c]
        if not cells:
            continue
        name = max((c for c in cells if not re.search(r"@|^\+?\d[\d\s-]+$|^\d+$", c)), key=len, default="")
        if len(name) < 4 or name.lower() in seen:
            continue
        seen.add(name.lower())
        email = next((c for c in cells if "@" in c), None)
        phone = next((c for c in cells if re.fullmatch(r"\+?\d[\d\s/-]{7,}", c)), None)
        dates = [d for d in (find_date(c, near=r"") for c in cells) if d]
        red = r["color"].replace(" ", "") in ("rgb(255,0,0)",) or "255, 0, 0" in r["color"]
        agencies.append({
            "id": hashlib.sha1(name.lower().encode()).hexdigest()[:10],
            "name": name,
            "licence": next((c for c in cells if re.fullmatch(r"[A-Z0-9/\-]{4,}", c)), None),
            "status": "pending" if red else "valid",
            "expires": max(dates).isoformat() if dates else None,
            "email": email,
            "phone": phone,
            "service": next((c for c in cells if re.search(r"foreign|local", c, re.I)), None),
            "website": next((c for c in cells if re.fullmatch(r"(https?://)?(www\.)?[a-z0-9\-]+(\.[a-z0-9\-]+)+(/\S*)?", c.strip(), re.I) and "@" not in c), None),
        })
    return agencies


SOCIAL = {
    "facebook": r"facebook\.com/(?!sharer|share|plugins|dialog|tr\b)[A-Za-z0-9_.\-/]+",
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
    todo = []
    for a in agencies:
        prev = old.get(a["id"], {})
        a.setdefault("website", prev.get("website"))
        a["socials"] = prev.get("socials", {})
        a["socials_checked"] = prev.get("socials_checked")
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


def main():
    cfg = read_json(HERE / "sources.json", {"sources": []})
    old = read_json(DATA / "jobs.json", {"jobs": []})
    old_jobs = [] if old.get("sample") else old.get("jobs", [])
    old_by_id = {j["id"]: j for j in old_jobs}
    jobs, ok_sources = {}, set()

    for s in cfg["sources"]:
        try:
            found = collect(s)
            if not found and any(j.get("org") == s["name"] for j in old_jobs):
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
        if j.get("type") in ("national", "county", "state") and j["org"] not in ok_sources and j["id"] not in jobs:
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

    wk = read_json(HERE / "workers_approved.json", {"workers": []}).get("workers", [])
    (DATA / "workers.json").write_text(json.dumps({"updated": now, "workers": wk}, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"Worker profiles: {len(wk)}")

    (HERE / "last_run.txt").write_text(f"Run on {now}\n" + "\n".join(report) + "\n", encoding="utf-8")
    if not ok_sources:
        sys.exit(1)  # makes GitHub email you that every source failed


if __name__ == "__main__":
    main()
