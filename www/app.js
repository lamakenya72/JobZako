/* Job Zako app, version 2. Plain JavaScript, no frameworks.
   Every screen is a page on a stack: tap opens a page, Back closes it. */
(() => {
const C = window.JOBZAKO || {};
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = {
  get(k, d) { try { const v = localStorage.getItem('jz_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('jz_' + k, JSON.stringify(v)); } catch (e) {} }
};
let L = store.get('lang', 0);
const X = (en, sw) => L ? sw : en;   // English or Kiswahili

/* ---------- Start screen words ---------- */
const T = {
  s_t1: ['Kazi Kenya', 'Kazi Kenya'], s_t2: ['Ng’ambo', 'Ng’ambo'], s_t3: ['Zero fees. Zero scams.', 'Bila ada. Bila utapeli.'],
  s_h: ['Your next <br>kazi starts <br><b>right here.</b>', 'Kazi yako <br>inayofuata <br><b>inaanzia hapa.</b>'],
  s_p: ['Real jobs in Kenya and abroad, updated every morning. Free, always.', 'Kazi halisi Kenya na ng’ambo, zinasasishwa kila asubuhi. Bure, daima.'],
  s_go: ['Start', 'Anza'],
  w_h: ['Before you start', 'Kabla ya kuanza'],
  w_p: ['Job Zako shows jobs from official sites and advertisers. It is always free for jobseekers.', 'Job Zako inaonyesha kazi kutoka tovuti rasmi na watangazaji. Ni bure kwa wanaotafuta kazi.'],
  agree: ['I am 18 or over. I understand Job Zako does not confirm that jobs are real, and I will not pay anyone before checking.', 'Nina miaka 18 au zaidi. Naelewa Job Zako haithibitishi kuwa kazi ni za kweli, na sitamlipa mtu kabla ya kukagua.'],
  start: ['Continue', 'Endelea']
};
const t = k => (T[k] || [k, k])[L];

/* ---------- Data ---------- */
let D = { jobs: { jobs: [] }, agencies: { agencies: [] }, alerts: { alerts: [] }, workers: { workers: [] } };
let offline = false;
async function load(name) {
  const base = C.DATA_URL && !C.DATA_URL.includes('YOUR-GITHUB-NAME') ? C.DATA_URL : null;
  if (base) {
    try {
      const r = await fetch(base + name + '.json?t=' + Date.now(), { cache: 'no-store' });
      if (r.ok) { const j = await r.json(); store.set('d_' + name, j); return j; }
    } catch (e) { offline = true; }
  }
  const c = store.get('d_' + name, null);
  if (c) return c;
  try { const r = await fetch('data/' + name + '.json'); return await r.json(); } catch (e) { return null; }
}

/* ---------- Dates and text ---------- */
const day0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const parse = s => { if (!s) return null; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
const fmt = d => d ? d.toLocaleDateString(L ? 'sw-KE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const fmtS = d => d ? d.toLocaleDateString(L ? 'sw-KE' : 'en-GB', { day: 'numeric', month: 'short' }) : '';
const fmtM = d => d ? d.toLocaleDateString(L ? 'sw-KE' : 'en-GB', { month: 'short', year: 'numeric' }) : '';
const daysTo = d => Math.round((day0(d) - day0(new Date())) / 864e5);
const WORDS3 = new Set(['new', 'one', 'all', 'top', 'big', 'pro', 'max', 'sun', 'sea', 'oil', 'gas', 'car', 'man', 'way', 'art', 'law', 'eco', 'air', 'hub', 'net', 'web', 'job', 'jobs', 'ark', 'era', 'ace', 'key', 'fly', 'joy', 'bay', 'leo']);
const SMALL = new Set(['of', 'and', 'the', 'for', 'in', 'to', 'a', 'on', 'at', 'by', 'na', 'ya', 'wa']);
function tc(s) {  // turn ALL CAPS names into Title Case
  s = String(s || '').trim();
  if (!s || s !== s.toUpperCase() || !/[A-Z]{3}/.test(s)) return s;
  return s.toLowerCase().replace(/[a-z0-9'’]+/g, (w, i) => {
    if (i > 0 && SMALL.has(w)) return w;
    if (/^(ltd|co|inc|plc)$/.test(w)) return w[0].toUpperCase() + w.slice(1);
    if ((w.length <= 4 && !/[aeiouy]/.test(w)) || (w.length <= 3 && !WORDS3.has(w))) return w.toUpperCase();
    if (/^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/.test(w)) return w.toUpperCase();
    return w[0].toUpperCase() + w.slice(1);
  });
}
function status(j) {
  const c = parse(j.closes);
  if (!c) return { k: 'nodate', label: X('Check advert', 'Angalia tangazo'), cls: 'gry', due: X('Date not given', 'Tarehe haijatolewa') };
  const n = daysTo(c);
  if (n < 0) return { k: 'closed', label: X('Closed', 'Imefungwa'), cls: 'bad', due: X('Closed ', 'Ilifungwa ') + fmtS(c) };
  if (n <= 7) return { k: 'soon', label: X('Closing soon', 'Inakaribia'), cls: 'amb', due: n === 0 ? X('Closes today', 'Inafungwa leo') : X(`${n} day${n > 1 ? 's' : ''} left`, `Siku ${n} zimebaki`) };
  return { k: 'open', label: X('Open', 'Wazi'), cls: 'ok', due: X('Closes ', 'Inafungwa ') + fmtS(c) };
}
const isNew = j => { const p = parse(j.posted); return p && daysTo(p) >= -1; };
function updatedLine() {
  const d = D.jobs.updated ? new Date(D.jobs.updated) : null;
  if (!d || isNaN(d)) return '';
  const n = daysTo(d), time = d.toLocaleTimeString(L ? 'sw-KE' : 'en-GB', { hour: 'numeric', minute: '2-digit' });
  const newN = D.jobs.jobs.filter(isNew).length;
  return X('Updated ', 'Imesasishwa ') + (n === 0 ? X('today', 'leo') : n === -1 ? X('yesterday', 'jana') : fmtS(d)) + ' ' + time + (newN ? ` · ${newN} ${X('new jobs', 'kazi mpya')}` : '');
}
const money = (n, c) => (c || 'KSh') + ' ' + Number(n).toLocaleString('en-KE');
const hit = (o, s) => !s || JSON.stringify(o).toLowerCase().includes(s);
const href = u => /^(https?:|tel:|mailto:)/i.test(u) ? u : 'https://' + u;
const official = u => /\.go\.ke(\/|$)|\.ac\.ke(\/|$)|un\.org|unv\.org/i.test(String(u || ''));

/* ---------- Icons ---------- */
const P = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', back: 'M15 18l-6-6 6-6', chev: 'M9 18l6-6-6-6',
  gov: 'M3 21h18M4 10h16M5 10v8M9 10v8M15 10v8M19 10v8M12 3l9 5H3z', plane: 'M2 16l20-8-8 13-2-6z',
  user: 'M16 21v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8', cv: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6M10 9h2',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', shieldok: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4', more: 'M5 12h.01M12 12h.01M19 12h.01',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3', bld: 'M4 20V6l8-3v17M12 9h8v11M2 20h20M7 9h2M7 13h2M15 13h2M15 16h2',
  pin: 'M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4', school: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17l-5.5 3 1-6.2L3 9.6l6.2-.9z', brief: 'M4 8h16v12H4zM9 8V5h6v3M4 13h16',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', save: 'M6 3h12v18l-6-4-6 4z', share: 'M4 12v8h16v-8M12 3v13M7 8l5-5 5 5',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', web: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2', mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  check: 'M5 12l5 5 9-10', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01', dl: 'M12 4v11M7 10l5 5 5-5M5 20h14', up: 'M12 16V4M7 9l5-5 5 5M5 20h14',
  file: 'M7 3h7l5 5v13H7zM14 3v5h5', sheet: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16', img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'
};
const ic = (k, s = 20, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;
const FB = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#1877f2" d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v8h4v-8H17l.5-4h-4V8.8c0-.5.3-.8.5-.8z"/></svg>';
const CHEV = `<span class="chev">${ic('chev', 18, 2.2)}</span>`;
const lg = (k, bg, fg, s) => `<span class="lg" style="${bg ? `background:${bg};color:${fg};` : ''}${s ? `width:${s}px;height:${s}px` : ''}">${ic(k, 20)}</span>`;

/* ---------- Job types ---------- */
function cat(j) {
  if (j.cat) return j.cat;
  if (j.type === 'overseas') return 'overseas';
  if (j.type === 'private') return 'private';
  if (j.type === 'embassy') return 'embassy';
  const s = ((j.title || '') + ' ' + (j.org || '')).toLowerCase();
  if (/\bintern(ship)?s?\b|attachment|graduate trainee/.test(s)) return 'intern';
  if (/teachers service commission|\btsc\b/.test(s)) return 'tsc';
  if (/police|\bkdf\b|defence forces|prisons|national youth service|\bnys\b|wildlife service|\bkws\b|coast guard|armed forces|recruitment of (constables|recruits)/.test(s)) return 'police';
  if (j.type === 'county') return 'county';
  if (j.type === 'state') return 'state';
  return 'national';
}
const GOV = [
  ['national', 'gov', ['National government', 'Serikali kuu'], ['Ministries · Public Service Commission', 'Wizara · Tume ya Utumishi wa Umma'], '#eef1fe', '#2346e8'],
  ['county', 'pin', ['County governments', 'Serikali za kaunti'], ['All 47 county boards', 'Bodi za kaunti zote 47'], '#e3f6ee', '#08704f'],
  ['state', 'bld', ['State corporations', 'Mashirika ya serikali'], ['KPLC, KRA, KenGen and more', 'KPLC, KRA, KenGen na mengine'], '#fff3d6', '#9a6400'],
  ['tsc', 'school', ['Teachers', 'Walimu'], ['Teachers Service Commission', 'Tume ya Huduma ya Walimu'], '#f1ecff', '#6a3fd1'],
  ['police', 'shield', ['Police & armed forces', 'Polisi na majeshi'], ['Recruitment notices', 'Matangazo ya kuajiri'], '#fff0ee', '#e0432f'],
  ['intern', 'star', ['Internships', 'Mafunzo kazini'], ['Public service internships', 'Mafunzo ya utumishi wa umma'], '#f0f1f5', '#3a4058']
];
const govJobs = () => D.jobs.jobs.filter(j => !['overseas', 'private', 'embassy'].includes(cat(j)));
const openJob = j => status(j).k !== 'closed';
const sortJobs = a => a.sort((x, y) => (status(x).k === 'closed') - (status(y).k === 'closed') || (parse(x.closes) || 9e15) - (parse(y.closes) || 9e15));

/* ---------- Agencies ---------- */
const agStatus = a => !a ? 'notfound' : a.status === 'pending' ? 'pending' : a.status === 'valid' && (!a.expires || daysTo(parse(a.expires)) >= 0) ? 'valid' : 'expired';
const agencyOf = j => { const k = String(j.agency || '').toLowerCase(); return k && D.agencies.agencies.find(a => a.id === j.agency || (a.licence && a.licence.toLowerCase() === k) || a.name.toLowerCase() === k); };
const norm = s => String(s || '').toLowerCase().replace(/\b(limited|ltd|company|co|agency|agencies|recruitment|international|services|kenya)\b/g, '').replace(/[^a-z0-9]/g, '');
const findAgency = name => { const n = norm(name); return n.length > 2 ? D.agencies.agencies.find(a => norm(a.name) === n || (a.licence && a.licence.toLowerCase() === String(name).trim().toLowerCase())) : null; };
function agBadge(a) {
  const k = agStatus(a), e = a && a.expires ? fmtM(parse(a.expires)) : '';
  if (k === 'valid') return `<span class="b ok">${ic('check', 13, 3)}${X('Valid', 'Halali')}${e ? X(' to ', ' hadi ') + e : ''}</span>`;
  if (k === 'pending') return `<span class="b amb">${X('Being checked by NEA', 'Inakaguliwa na NEA')}</span>`;
  if (k === 'notfound') return `<span class="b bad">${ic('x', 13, 3)}${X('Not on NEA list', 'Haipo kwenye orodha ya NEA')}</span>`;
  return `<span class="b bad">${ic('x', 13, 3)}${X('Not valid', 'Si halali')}${e ? ' · ' + e : ''}</span>`;
}
const SOC = { website: ['Website', 'Tovuti'], facebook: ['Facebook', 'Facebook'], instagram: ['Instagram', 'Instagram'], tiktok: ['TikTok', 'TikTok'], x: ['X', 'X'], linkedin: ['LinkedIn', 'LinkedIn'], youtube: ['YouTube', 'YouTube'], whatsapp: ['WhatsApp', 'WhatsApp'] };
const SOCICON = { website: `<span style="color:#2346e8">${ic('web', 22)}</span>`, facebook: FB, email: `<span style="color:#3a4058">${ic('mail', 21)}</span>`, phone: `<span style="color:#08704f">${ic('phone', 21)}</span>` };
const socLetter = (k, c) => `<b style="font-size:13px;color:${c}">${k === 'instagram' ? 'IG' : k === 'tiktok' ? 'TT' : k === 'linkedin' ? 'in' : k === 'youtube' ? 'YT' : k === 'whatsapp' ? 'WA' : 'X'}</b>`;
const SOCCOL = { instagram: '#c13584', tiktok: '#111628', linkedin: '#0a66c2', youtube: '#c4302b', whatsapp: '#128c3e', x: '#111628' };

/* ---------- Page stack ---------- */
let stack = [{ p: 'home' }];
const cur = () => stack[stack.length - 1];
function go(p, args = {}) { cur().scroll = $('main')?.scrollTop || 0; stack.push({ p, ...args }); render(); }
function home() { stack = [{ p: 'home' }]; render(); }
function back() {
  if ($('sheet').open) { $('sheet').close(); return true; }
  if (stack.length > 1) { stack.pop(); render(cur().scroll); return true; }
  return false;
}
const App = window.Capacitor?.Plugins?.App;
if (App) App.addListener('backButton', () => { if (!back()) App.exitApp(); });

function render(scroll = 0) {
  const r = cur(), pg = PAGES[r.p](r);
  const left = r.p === 'home' ? `<span class="logo">JZ</span>` : `<button class="ib" data-a="back" aria-label="${X('Back', 'Rudi')}">${ic('back', 20, 2.4)}</button>`;
  const right = (pg.right || '') + (r.p === 'home' ? `<button class="ib" data-a="lang" aria-label="Language">${L ? 'SW' : 'EN'}</button>` : `<button class="ib" data-a="home" aria-label="${X('Home', 'Mwanzo')}">${ic('home', 19)}</button>`);
  const SEC = { home: 'home', search: 'gov', gov: 'gov', list: r.cat === 'private' ? 'co' : 'gov', job: (() => { const j = D.jobs.jobs.find(x => x.id === r.id); return j && cat(j) === 'overseas' ? 'over' : j && cat(j) === 'embassy' ? 'emb' : j && cat(j) === 'private' ? 'co' : 'gov'; })(), emb: 'emb', over: 'over', agency: 'over', workers: 'wk', worker: 'wk', req: 'wk', cv: 'cv', cvview: 'cv', scam: 'scam' };
  $('app').dataset.s = SEC[r.p] || 'more';
  $('app').innerHTML = `<header class="top">${left}<h1${r.p === 'home' ? ' style="font-size:22px"' : ''}>${esc(pg.title)}</h1>${right}</header><main class="main" id="main">${pg.body}</main>${pg.foot ? `<div class="foot">${pg.foot}</div>` : ''}`;
  document.documentElement.lang = L ? 'sw' : 'en';
  if (pg.list) drawList();
  const q = $('q'); if (q) q.oninput = () => { r.q = q.value; drawList(); };
  if (pg.after) pg.after();
  $('main').scrollTop = scroll;
}
function drawList() { const pg = PAGES[cur().p](cur()); if (pg.list && $('list')) $('list').innerHTML = pg.list(); }
const searchBox = (r, ph) => `<label class="search">${ic('search', 19)}<input id="q" type="search" placeholder="${esc(ph)}" aria-label="${esc(ph)}" value="${esc(r.q || '')}"></label>`;
const chips = (r, key, list) => `<div class="chips">${list.map(([v, x]) => `<button class="chip" data-a="chip" data-k="${key}" data-v="${esc(v)}" aria-pressed="${(r[key] || '') === v}">${esc(x)}</button>`).join('')}</div>`;
const seg = (r, key, list) => `<div class="seg">${list.map(([v, x]) => `<button data-a="seg" data-k="${key}" data-v="${v}" aria-pressed="${(r[key] || list[0][0]) === v}">${esc(x)}</button>`).join('')}</div>`;
const safe = (txt) => `<button class="safe" data-a="warn">${ic('shield', 20)}<span>${esc(txt)}</span><b>${X('Why?', 'Kwa nini?')}</b></button>`;
const empty = (txt, btn = '') => `<div class="empty">${esc(txt)}${btn}</div>`;
const tabBtn = (a, v, icon, title, sub, num, bg, fg) => `<button class="tab" data-a="${a}" data-v="${esc(v)}">${lg(icon, bg, fg)}<span class="rt"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${num !== '' && num != null ? `<span class="n">${num}</span>` : ''}${CHEV}</button>`;

/* ---------- Job rows ---------- */
function jobRow(j) {
  const st = status(j), c = cat(j);
  const icon = c === 'overseas' ? lg('plane', '#fff0ee', '#e0432f') : c === 'embassy' ? lg('globe', '#e0f6fa', '#0891b2') : c === 'private' ? lg('brief', '#fff3d6', '#9a6400') : lg('bld');
  const ag = c === 'overseas' ? agencyOf(j) : null;
  const sub = c === 'overseas' ? `${esc(j.country || '')} · ${X('via', 'kupitia')} ${esc(tc(ag ? ag.name : j.agency || j.org || ''))}` : `${esc(tc(j.org))}${j.county ? ' · ' + esc(j.county) : j.sector ? ' · ' + esc(j.sector) : ''}`;
  return `<button class="row" data-a="job" data-v="${esc(j.id)}">${icon}<span class="rt"><span class="t">${esc(tc(j.title))}</span><span class="m">${sub}</span><span class="meta"><span class="b ${st.cls}">${esc(st.label)}</span>${isNew(j) ? `<span class="b blu">${X('New', 'Mpya')}</span>` : ''}${j.pay ? `<span class="d">${esc(money(j.pay, j.currency))}</span>` : ''}<span class="d">${ic('cal', 14)}${esc(st.due)}</span></span></span>${saved.includes(j.id) ? `<span class="chev" style="color:#2346e8">${ic('save', 18)}</span>` : CHEV}</button>`;
}
const jobList = list => list.length ? `<div class="card">${list.map(jobRow).join('')}</div>` : '';
let saved = store.get('saved', []);

/* ---------- Pages ---------- */
const PAGES = {
  home(r) {
    const g = govJobs().filter(openJob).length, nv = D.agencies.agencies.filter(a => agStatus(a) === 'valid').length;
    const ov = D.jobs.jobs.filter(j => cat(j) === 'overseas' && openJob(j) && agStatus(agencyOf(j)) === 'valid').length;
    const u = updatedLine(), hr = new Date().getHours();
    const hi = hr < 12 ? X('Habari ya asubuhi', 'Habari ya asubuhi') : hr < 17 ? X('Habari ya mchana', 'Habari ya mchana') : X('Habari ya jioni', 'Habari ya jioni');
    const T = (v, icon, bg, title, sub, num, cls = '') => `<button class="htab ${cls}" data-a="go" data-v="${v}" style="background:${bg}"><span class="hi">${ic(icon, 24, 2.2)}</span><span class="rt"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${num ? `<span class="n">${num}</span>` : ''}<span class="ar">${ic('chev', 16, 2.6)}</span></button>`;
    return { title: 'Job Zako Kenya', body:
      `<section class="hero"><span class="c1"></span><span class="c2"></span><span class="dot"></span>` +
      `<div class="hbar"><span class="sicon">JZ</span><b>Job Zako <em class="ke">Kenya</em><i>.</i></b><button class="ib" data-a="lang" aria-label="Language">${L ? 'SW' : 'EN'}</button></div>` +
      `<h1>${esc(hi)} 👋<br>${X('Find your next', 'Tafuta kazi yako')} <em>${X('kazi.', 'inayofuata.')}</em></h1>` +
      `<button class="search" data-a="go" data-v="search" style="text-align:left">${ic('search', 19)}<span>${X('Search any job or agency', 'Tafuta kazi au wakala')}</span></button>` +
      (u ? `<span class="upd"><i></i>${esc(u)}</span>` : '') + `</section>` +
      (offline ? `<div class="info">${ic('info')}${X('You are offline. Showing jobs saved on your phone.', 'Huna mtandao. Unaona kazi zilizohifadhiwa.')}</div>` : '') +
      `<div class="htabs">` +
      T('gov', 'gov', '#2346e8', X('Government jobs', 'Kazi za serikali'), X('National, county, state corporations', 'Kitaifa, kaunti, mashirika'), g) +
      T('over', 'plane', '#ff5a47', X('Overseas jobs & agencies', 'Ng’ambo na mawakala'), ov ? X(`${ov} jobs · licensed agencies only`, `Kazi ${ov} · mawakala wenye leseni`) : X(`${nv} licensed agencies`, `Mawakala ${nv} wenye leseni`), ov || '') +
      T('emb', 'globe', '#0891b2', X('Embassy & AU jobs', 'Kazi za balozi na AU'), X('Embassies in Kenya and the African Union', 'Balozi zilizo Kenya na Umoja wa Afrika'), D.jobs.jobs.filter(j => cat(j) === 'embassy' && openJob(j)).length || '') +
      T('list:private', 'brief', '#e0308a', X('Company jobs', 'Kazi za kampuni'), X('Banks, factories, transport, NGOs and more', 'Benki, viwanda, usafiri, NGO na zaidi'), D.jobs.jobs.filter(j => cat(j) === 'private' && openJob(j)).length || '') +
      T('workers', 'user', '#0a9f6a', X('Workers', 'Wafanyakazi'), X('Post your skills or find a worker', 'Weka ujuzi au pata mfanyakazi')) +
      T('cv', 'cv', '#7c4dff', X('CV maker', 'Tengeneza CV'), X('A free CV in 5 minutes', 'CV bure kwa dakika 5')) +
      T('scam', 'shield', '#ffc21a', X('Scam check', 'Kagua utapeli'), X('Paste a job message to check it', 'Bandika ujumbe wa kazi uukague'), '', 'y') +
      T('more', 'more', '#c6ff4d', X('More', 'Zaidi'), X('Online jobs, employers, help', 'Kazi mtandaoni, waajiri, msaada'), '', 'l') +
      `</div><span class="hfoot">${X('Free for jobseekers · Made in Kenya 🇰🇪', 'Bure kwa wanaotafuta kazi · Imetengenezwa Kenya 🇰🇪')}</span>` };
  },
  search(r) {
    return { title: X('Search', 'Tafuta'), body: searchBox(r, X('Job, county, country or agency', 'Kazi, kaunti, nchi au wakala')) + '<div id="list" style="display:contents"></div>',
      after() { setTimeout(() => $('q')?.focus(), 50); },
      list() {
        const s = (r.q || '').trim().toLowerCase();
        if (s.length < 2) return `<span class="note">${X('Type at least 2 letters.', 'Andika angalau herufi 2.')}</span>`;
        const jobs = sortJobs(D.jobs.jobs.filter(j => openJob(j) && hit(j, s))).slice(0, 40);
        const ags = D.agencies.agencies.filter(a => hit({ n: a.name, l: a.licence }, s)).slice(0, 15);
        return (jobs.length ? `<span class="grp">${X('Jobs', 'Kazi')} · ${jobs.length}</span>${jobList(jobs)}` : '') +
          (ags.length ? `<span class="grp">${X('Agencies', 'Mawakala')} · ${ags.length}</span><div class="card">${ags.map(agRow).join('')}</div>` : '') +
          (!jobs.length && !ags.length ? empty(X('Nothing found. Try another word.', 'Hakuna kilichopatikana. Jaribu neno lingine.')) : '');
      } };
  },
  gov(r) {
    const all = govJobs().filter(openJob);
    return { title: X('Government jobs', 'Kazi za serikali'), body:
      `<span class="note">${X('Choose a type. Government jobs are free to apply on official sites.', 'Chagua aina. Kazi za serikali ni bure kuomba kwenye tovuti rasmi.')}</span>` +
      GOV.map(([k, icon, n, s, bg, fg]) => tabBtn('go', 'list:' + k, icon, n[L], s[L], all.filter(j => cat(j) === k).length, bg, fg)).join('') };
  },
  list(r) {
    const g = GOV.find(x => x[0] === r.cat), isCo = r.cat === 'county';
    const base = r.cat === 'private' ? D.jobs.jobs.filter(j => cat(j) === 'private') : govJobs().filter(j => cat(j) === r.cat);
    const counties = isCo ? [...new Set(base.map(j => j.county).filter(Boolean))].sort() : r.cat === 'private' ? [...new Set(base.map(j => j.sector).filter(Boolean))].sort() : [];
    const title = r.cat === 'private' ? X('Company jobs', 'Kazi za kampuni') : g[2][L];
    return { title, body:
      searchBox(r, isCo ? X('Search job or county', 'Tafuta kazi au kaunti') : X('Search job', 'Tafuta kazi')) +
      chips(r, 'f', [['', isCo ? X('All counties', 'Kaunti zote') : X('All', 'Zote')], ...counties.map(c => [c, c]), ['open', X('Open only', 'Zilizo wazi')], ['saved', X('Saved', 'Zilizohifadhiwa')]]) +
      '<div id="list" style="display:contents"></div>' +
      (r.cat === 'private' ? safe(X('Never pay to get a job.', 'Usilipe ili upate kazi.')) : ''),
      list() {
        const s = (r.q || '').trim().toLowerCase(), f = r.f || '';
        const l = sortJobs(base.filter(j => hit(j, s) && (f === 'open' ? openJob(j) : f === 'saved' ? saved.includes(j.id) : f ? (j.county === f || j.sector === f) && openJob(j) : openJob(j))));
        return `<span class="note">${l.length} ${X(l.length === 1 ? 'job' : 'jobs', 'kazi')} · ${X('closing soonest first', 'zinazofungwa mapema kwanza')}</span>` + (jobList(l) ||
          empty(r.cat === 'private' ? X('No company jobs yet. Employers can post for free.', 'Bado hakuna kazi za kampuni. Waajiri wanaweza kutangaza bure.') : X('No open jobs of this type today. We check every morning.', 'Hakuna kazi wazi za aina hii leo. Tunakagua kila asubuhi.'),
            r.cat === 'private' ? `<button class="btn o sm" data-a="go" data-v="post">${X('Post a job', 'Tangaza kazi')}</button>` : `<button class="btn o sm" data-a="go" data-v="sites">${X('See official job sites', 'Ona tovuti rasmi za kazi')}</button>`));
      } };
  },
  job(r) {
    const j = D.jobs.jobs.find(x => x.id === r.id); if (!j) return { title: '', body: '' };
    const st = status(j), c = cat(j), p = parse(j.posted), ag = agencyOf(j), em = c === 'embassy', gv = !['overseas', 'private', 'embassy'].includes(c);
    const kind = em ? (j.org === 'African Union' ? X('African Union', 'Umoja wa Afrika') : X('Embassy', 'Ubalozi')) : c === 'overseas' ? X('Overseas', 'Ng’ambo') : c === 'private' ? X('Company', 'Kampuni') : (GOV.find(g => g[0] === c) || GOV[0])[2][L];
    const kv = [[X('Advertised', 'Ilitangazwa'), p && fmt(p)], [X('Closes', 'Inafungwa'), j.closes ? fmt(parse(j.closes)) + (st.k === 'open' || st.k === 'soon' ? ' · ' + (daysTo(parse(j.closes)) === 0 ? X('today', 'leo') : X(`${daysTo(parse(j.closes))} days left`, `siku ${daysTo(parse(j.closes))}`)) : '') : X('Not given: check the advert', 'Haijatolewa: angalia tangazo')],
      [X('Location', 'Mahali'), j.country || j.county || j.location], [j.from_site ? X('Pay', 'Mshahara') : X('Pay a month', 'Mshahara kwa mwezi'), j.pay && money(j.pay, j.currency)], [X('Contract', 'Mkataba'), j.months && j.months + X(' months', ' miezi')],
      [X('Housing', 'Nyumba'), j.housing != null && (j.housing ? X('Provided', 'Inatolewa') : X('Not provided', 'Haitolewi'))], [X('Costs to you', 'Gharama zako'), j.costs], [X('You need', 'Unahitaji'), j.needs], [X('Source', 'Chanzo'), j.source]].filter(x => x[1]);
    return { title: X('Job details', 'Maelezo ya kazi'), right: `<button class="ib" data-a="save" data-v="${esc(j.id)}" aria-label="${X('Save', 'Hifadhi')}" style="${saved.includes(j.id) ? 'color:#2346e8;border-color:#cdd6fb' : ''}">${ic('save', 18)}</button>`,
      body: `<div class="hd">${c === 'overseas' ? lg('plane', '#fff0ee', '#e0432f', 48) : lg('bld', '', '', 48)}<h2>${esc(tc(j.title))}</h2><span class="m" style="font-size:14px;white-space:normal">${esc(tc(j.org || (ag && ag.name) || ''))}</span><span class="meta"><span class="b ${st.cls}">${esc(st.label)}</span><span class="b gry">${esc(kind)}</span>${j.from_site ? `<span class="b amb">${X('From agency website', 'Kutoka tovuti ya wakala')}</span>` : ''}${isNew(j) ? `<span class="b blu">${X('New', 'Mpya')}</span>` : ''}</span></div>` +
        `<div class="card">${kv.map(([a, b]) => `<div class="kv"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>` +
        (j.details ? `<div class="card" style="padding:14px"><p class="p">${esc(j.details)}</p></div>` : '') +
        (c === 'overseas' ? `<div class="card"><button class="row" data-a="agency" data-v="${esc(ag ? ag.id : '')}" style="align-items:center">${lg('bld')}<span class="rt"><span class="t">${esc(tc(ag ? ag.name : j.agency || X('Agency not named', 'Wakala hajatajwa')))}</span><span class="meta">${agBadge(ag)}</span></span>${ag ? CHEV : ''}</button></div>` : '') +
        safe(em ? X('Embassies never charge fees to apply.', 'Balozi hazitozi ada ya kuomba.') : gv ? X('Government jobs are free. Never pay.', 'Kazi za serikali ni bure. Usilipe.') : c === 'overseas' ? X('Confirm the agency and the embassy before you pay.', 'Thibitisha wakala na ubalozi kabla ya kulipa.') : X('Never pay to get a job.', 'Usilipe ili upate kazi.')) +
        `<div class="g2"><button class="btn o sm" data-a="share" data-v="${esc(j.id)}">${ic('share', 17)}${X('Share', 'Shiriki')}</button><button class="btn o sm" data-a="report" data-v="${esc(j.id)}" style="color:#b3261e">${X('Report', 'Ripoti')}</button></div>`,
      foot: j.url ? `<a class="btn" href="${esc(href(j.url))}" ${(gv && official(j.url)) || em ? '' : 'data-pw'} target="_blank" rel="noopener">${gv || em ? X('Apply on official site', 'Omba kwenye tovuti rasmi') : X('Open the advert', 'Fungua tangazo')} ${ic('ext', 18, 2.2)}</a>` : (c === 'overseas' && ag ? `<button class="btn" data-a="agency" data-v="${esc(ag.id)}">${X('Contact the agency', 'Wasiliana na wakala')}</button>` : '') };
  },
  over(r) {
    const tabv = r.tab || 'jobs';
    const ojobs = D.jobs.jobs.filter(j => cat(j) === 'overseas' && openJob(j));
    const ok = ojobs.filter(j => agStatus(agencyOf(j)) === 'valid');
    const nv = D.agencies.agencies.filter(a => agStatus(a) === 'valid').length, nb = D.agencies.agencies.length - nv;
    const top = seg(r, 'tab', [['jobs', X('Overseas jobs', 'Kazi ng’ambo') + ' · ' + ok.length], ['ag', X('Agencies', 'Mawakala') + ' · ' + D.agencies.agencies.length.toLocaleString('en-KE')]]);
    if (tabv === 'jobs') return { title: X('Overseas jobs & agencies', 'Ng’ambo na mawakala'), body: top +
      searchBox(r, X('Search job or country', 'Tafuta kazi au nchi')) + safe(X('Confirm the agency and the embassy before you pay.', 'Thibitisha wakala na ubalozi kabla ya kulipa.')) + '<div id="list" style="display:contents"></div>',
      list() {
        const s = (r.q || '').trim().toLowerCase();
        const l = sortJobs(ok.filter(j => hit({ ...j, a: (agencyOf(j) || {}).name }, s)));
        return jobList(l) || empty(X('No overseas jobs posted yet. Only jobs from agencies with a valid NEA licence are shown here.', 'Bado hakuna kazi za ng’ambo. Hapa zinaonyeshwa tu kazi za mawakala wenye leseni halali ya NEA.'),
          `<button class="btn o sm" data-a="seg" data-k="tab" data-v="ag">${X('See licensed agencies', 'Ona mawakala wenye leseni')}</button><a class="btn o sm" href="https://www.neaims.go.ke" target="_blank" rel="noopener">${X('NEA job board', 'Kazi za NEA')} ${ic('ext', 16)}</a>`) +
          (ojobs.length > ok.length ? `<span class="note">${X('Jobs from agencies without a valid licence are hidden.', 'Kazi za mawakala wasio na leseni halali zimefichwa.')}</span>` : '');
      } };
    return { title: X('Overseas jobs & agencies', 'Ng’ambo na mawakala'), body: top +
      searchBox(r, X('Agency name or licence number', 'Jina la wakala au nambari ya leseni')) +
      chips(r, 'f', [['', X('Licence valid', 'Leseni halali') + ' · ' + nv], ['jobs', X('With jobs', 'Zenye kazi') + ' · ' + new Set(D.jobs.jobs.filter(j => cat(j) === 'overseas' && openJob(j)).map(j => j.agency)).size], ['bad', X('Not valid', 'Si halali') + ' · ' + nb]]) +
      `<span class="note">${X('From the NEA register', 'Kutoka orodha ya NEA')} · ${esc(D.agencies.updated ? fmt(new Date(D.agencies.updated)) : '')}</span><div id="list" style="display:contents"></div>`,
      list() {
        const s = (r.q || '').trim().toLowerCase();
        const withJobs = new Set(D.jobs.jobs.filter(j => cat(j) === 'overseas' && openJob(j)).map(j => j.agency));
        const l = D.agencies.agencies.filter(a => (r.f === 'bad' ? agStatus(a) !== 'valid' : r.f === 'jobs' ? withJobs.has(a.id) && agStatus(a) === 'valid' : agStatus(a) === 'valid') && hit({ n: a.name, l: a.licence, e: a.email }, s));
        if (!l.length) return s ? `<div class="empty"><span class="b bad">${X('Not found', 'Haikupatikana')}</span>${X('No agency with that name or number is on the NEA list. It may be spelt differently. Check on neaims.go.ke before you go further.', 'Hakuna wakala mwenye jina au nambari hiyo kwenye orodha ya NEA. Huenda limeandikwa tofauti. Kagua kwenye neaims.go.ke kabla ya kuendelea.')}<a class="btn o sm" href="https://www.neaims.go.ke" target="_blank" rel="noopener">neaims.go.ke ${ic('ext', 16)}</a></div>` : empty('—');
        return `<div class="card">${l.slice(0, 60).map(agRow).join('')}</div>` + (l.length > 60 ? `<span class="note">${X(`Showing 60 of ${l.length}. Search to find others.`, `Inaonyesha 60 kati ya ${l.length}. Tafuta kupata wengine.`)}</span>` : '');
      } };
  },
  emb(r) {
    const all = sortJobs(D.jobs.jobs.filter(j => cat(j) === 'embassy' && openJob(j)));
    const names = [...new Set(all.map(j => j.org))].sort();
    return { title: X('Embassy & AU jobs', 'Kazi za balozi na AU'), body:
      `<span class="note">${X('Jobs at embassies in Kenya and at the African Union, from their official pages.', 'Kazi za balozi zilizo Kenya na Umoja wa Afrika, kutoka kurasa zao rasmi.')}</span>` +
      (names.length > 1 ? chips(r, 'f', [['', X('All', 'Zote')], ...names.map(n => [n, n.replace(/^(Embassy of (the )?|Royal |The )/, '').replace(/ (Nairobi|in Kenya)$/, '')])]) : '') +
      `<div id="list" style="display:contents"></div>` + safe(X('Embassies and the AU never charge fees to apply.', 'Balozi na AU hazitozi ada ya kuomba.')) +
      `<span class="grp">${X('Official embassy job pages', 'Kurasa rasmi za kazi za balozi')}</span><div class="card">${EMBASSIES.map(([n, u]) => `<a class="row" href="${u}" target="_blank" rel="noopener" style="align-items:center">${lg('globe', '#e0f6fa', '#0891b2', 38)}<span class="rt"><span class="t" style="font-size:14px">${esc(n)}</span><span class="m">${esc(u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</span></span><span class="chev">${ic('ext', 16)}</span></a>`).join('')}</div>`,
      list() {
        const l = all.filter(j => !r.f || j.org === r.f);
        return `<span class="note">${l.length} ${X(l.length === 1 ? 'job' : 'jobs', 'kazi')}</span>` + (jobList(l) || empty(X('No embassy jobs open today. We check every morning. You can also open the official pages below.', 'Hakuna kazi za balozi leo. Tunakagua kila asubuhi. Unaweza pia kufungua kurasa rasmi hapa chini.')));
      } };
  },
  agency(r) {
    const a = D.agencies.agencies.find(x => x.id === r.id); if (!a) return { title: '', body: '' };
    const k = agStatus(a), jobs = D.jobs.jobs.filter(j => cat(j) === 'overseas' && agencyOf(j) === a && openJob(j));
    const band = k === 'valid' ? `<div class="band ok">${ic('check', 18, 3)}${X('Licence valid until ', 'Leseni halali hadi ')}${esc(a.expires ? fmt(parse(a.expires)) : '—')}</div>` : `<div class="band bad">${ic('x', 18, 3)}${k === 'pending' ? X('Being checked by NEA', 'Inakaguliwa na NEA') : X('Licence not valid', 'Leseni si halali')}${a.expires ? X(' · expired ', ' · iliisha ') + esc(fmt(parse(a.expires))) : ''}</div>`;
    const links = [...(a.website ? [['website', href(a.website)]] : []), ...Object.entries(a.socials || {}).filter(([s, u]) => SOC[s] && u && s !== 'website')];
    const contact = [...(a.phone ? [['phone', 'tel:' + a.phone.replace(/[^\d+]/g, ''), a.phone]] : []), ...(a.email ? [['email', 'mailto:' + a.email.split(/[\/,; ]/)[0], a.email.split(/[\/,; ]/)[0]]] : [])];
    const lrow = (k, u, label, name) => `<a class="row" href="${esc(u)}" data-pw target="_blank" rel="noopener" style="align-items:center"><span class="lg" style="width:40px;height:40px;background:#fff;border:1px solid var(--line)">${SOCICON[k] || socLetter(k, SOCCOL[k])}</span><span class="rt"><span class="t" style="font-size:15px">${esc(label)}</span><span class="m" style="color:${SOCCOL[k] || '#2346e8'};font-weight:700">${esc(name)}</span></span><span class="chev">${ic('ext', 16)}</span></a>`;
    return { title: X('Agency', 'Wakala'), body:
      `<div class="card"><div class="hd" style="border:0;border-radius:0">${lg('bld', '', '', 48)}<h2 style="font-size:21px">${esc(tc(a.name))}</h2><span class="m" style="font-size:14px;white-space:normal">${esc(a.service ? tc(a.service) : X('Recruitment agency', 'Wakala wa ajira'))}</span></div>${band}</div>` +
      (k === 'valid' ? `<span class="grp">${X('Jobs advertised', 'Kazi zilizotangazwa')} · ${jobs.length}</span>` + (jobList(jobs) || empty(X('No open jobs found on this agency’s website today. Check their pages below.', 'Hakuna kazi wazi kwenye tovuti ya wakala huyu leo. Angalia kurasa zao hapa chini.'))) : `<div class="err">${X('Do not deal with an agency whose licence is not valid.', 'Usishughulike na wakala ambaye leseni yake si halali.')}</div>`) +
      (links.length ? `<span class="grp">${X('Website and social media', 'Tovuti na mitandao ya kijamii')} · ${links.length}</span><div class="card">${links.map(([s, u]) => lrow(s, u, SOC[s][L], handle(s, u))).join('')}</div>` : '') +
      (contact.length ? `<span class="grp">${X('Contact', 'Mawasiliano')}</span><div class="card">${contact.map(([s, u, v]) => lrow(s, u, s === 'phone' ? X('Call', 'Piga simu') : 'Email', v)).join('')}</div>` : '') +
      `<div class="card">${[[X('Licence no.', 'Nambari ya leseni'), a.licence], [X('Licence type', 'Aina ya leseni'), a.service && tc(a.service)], [X('Office', 'Ofisi'), a.office], [X('Checked', 'Imekaguliwa'), X('NEA register', 'Orodha ya NEA') + (D.agencies.updated ? ', ' + fmt(new Date(D.agencies.updated)) : '')]].filter(x => x[1]).map(([x, y]) => `<div class="kv"><span>${esc(x)}</span><b>${esc(y)}</b></div>`).join('')}</div>` +
      safe(X('Agencies may ask for fees. Check first.', 'Mawakala wanaweza kuomba ada. Kagua kwanza.')) +
      `<a class="btn o" href="https://www.neaims.go.ke" target="_blank" rel="noopener">${X('Confirm on NEA website', 'Thibitisha kwenye tovuti ya NEA')} ${ic('ext', 17, 2.2)}</a>` +
      `<span class="note">${X('Links come from the agency’s own website. Fake pages copy agency names.', 'Viungo vimetoka kwenye tovuti ya wakala. Kurasa bandia huiga majina ya mawakala.')}</span>` };
  },
  workers(r) {
    const tabv = r.tab || 'find';
    const top = seg(r, 'tab', [['find', X('Find a worker', 'Pata mfanyakazi')], ['post', X('Post my skills', 'Weka ujuzi wangu')]]);
    if (tabv === 'post') return profileForm(top);
    return { title: X('Workers', 'Wafanyakazi'), body: top + searchBox(r, X('Search profession or county', 'Tafuta taaluma au kaunti')) +
      chips(r, 'f', [['', X('All', 'Wote')], ['exp', X('Learned on the job', 'Walijifunza kazini')], ['cert', X('Certified', 'Wenye vyeti')], ['abroad', X('Ready for abroad', 'Tayari ng’ambo')]]) +
      `<span class="note">${X('Numbers stay hidden until the worker accepts.', 'Nambari zinafichwa hadi mfanyakazi akubali.')}</span><div id="list" style="display:contents"></div>`,
      list() {
        const s = (r.q || '').trim().toLowerCase(), f = r.f;
        const l = (D.workers.workers || []).filter(w => hit(w, s) && (!f || (f === 'exp' ? (w.learned || []).length : f === 'cert' ? w.certs && !/^none$/i.test(w.certs) : /abroad/i.test(w.wants || ''))));
        const COL = [['#eef1fe', '#2346e8'], ['#fff0ee', '#e0432f'], ['#e3f6ee', '#08704f'], ['#fff3d6', '#9a6400'], ['#f1ecff', '#6a3fd1']];
        return l.length ? `<div class="card">${l.map((w, i) => `<div class="row"><button data-a="worker" data-v="${esc(w.id)}" style="all:unset;cursor:pointer;display:flex;gap:12px;flex:1;min-width:0"><span class="av" style="background:${COL[i % 5][0]};color:${COL[i % 5][1]}">${esc(String(w.name || '?')[0])}</span><span class="rt"><span class="t">${esc(w.name)} · ${esc(w.profession)}</span><span class="m">${esc(w.years)} ${X('years', 'miaka')} · ${esc(w.county)}</span><span class="meta">${(w.learned || []).length ? `<span class="b ok">${X('Learned on the job', 'Alijifunza kazini')}</span>` : ''}${w.certs && !/^none$/i.test(w.certs) ? `<span class="b blu">${esc(w.certs)}</span>` : ''}</span></span></button><button class="mini" data-a="go" data-v="req:${esc(w.id)}">${X('Request', 'Omba')}</button></div>`).join('')}</div>` : empty(X('No workers match. Try another word.', 'Hakuna mfanyakazi anayelingana. Jaribu neno lingine.'));
      } };
  },
  worker(r) {
    const w = (D.workers.workers || []).find(x => x.id === r.id); if (!w) return { title: '', body: '' };
    const rows = [[X('Experience', 'Uzoefu'), `${w.years} ${X('years', 'miaka')}`], [X('How they learned', 'Alivyojifunza'), (w.learned || []).join(', ')], [X('Certificates', 'Vyeti'), w.certs || X('None', 'Hakuna')], [X('Skills', 'Ujuzi'), w.skills], [X('Languages', 'Lugha'), w.languages], [X('County', 'Kaunti'), w.county], [X('Wants work in', 'Anataka kazi'), w.wants], [X('Passport', 'Pasipoti'), w.passport], [X('Available', 'Anapatikana'), w.available]].filter(x => x[1]);
    return { title: X('Worker', 'Mfanyakazi'), body: `<div class="hd"><span class="av" style="background:#eef1fe;color:#2346e8;width:52px;height:52px;font-size:20px">${esc(String(w.name)[0])}</span><h2>${esc(w.name)} · ${esc(w.profession)}</h2>${w.about ? `<p class="p">${esc(w.about)}</p>` : ''}</div><div class="card">${rows.map(([a, b]) => `<div class="kv"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div><span class="note">${X('Details are given by the worker. Employers: check skills before you hire.', 'Maelezo yametolewa na mfanyakazi. Waajiri: kagueni ujuzi kabla ya kuajiri.')}</span>`,
      foot: `<button class="btn" data-a="go" data-v="req:${esc(w.id)}">${X('Request contact', 'Omba mawasiliano')}</button>` };
  },
  req(r) {
    return { title: X('Request contact', 'Omba mawasiliano'), body: `<span class="note">${X('For employers and agencies. Job Zako asks the worker first. If they accept, we send you their number.', 'Kwa waajiri na mawakala. Job Zako itamuuliza mfanyakazi kwanza. Akikubali, tutakutumia nambari yake.')} ID: ${esc(r.id)}</span>` +
      fld('r1', X('Your name', 'Jina lako'), 'autocomplete="name"') + fld('r2', X('Company or agency', 'Kampuni au wakala')) + fld('r3', X('NEA licence no. (for jobs abroad)', 'Nambari ya leseni ya NEA (kazi za ng’ambo)')) + fld('r4', X('Your phone or email', 'Simu au barua pepe yako')) +
      `<label class="f">${X('Which job is it for?', 'Ni kwa kazi gani?')}<textarea class="field" id="r5" rows="3"></textarea></label><div id="ferr" class="err" hidden></div>`,
      foot: `<button class="btn" data-a="sendreq" data-v="${esc(r.id)}">${X('Send request', 'Tuma ombi')}</button>` };
  },
  cv: r => cvPage(r),
  cvview: r => cvView(r),
  scam(r) {
    return { title: X('Scam check', 'Kagua utapeli'), body:
      `<span class="note" style="font-size:14px">${X('Paste a job message from WhatsApp, TikTok or Facebook.', 'Bandika ujumbe wa kazi kutoka WhatsApp, TikTok au Facebook.')}</span>` +
      `<textarea class="field" id="msg" rows="5" placeholder="${X('Paste the message here', 'Bandika ujumbe hapa')}">${esc(r.msg || '')}</textarea>` +
      `<div class="g2"><button class="btn sm" data-a="scan">${X('Check message', 'Kagua ujumbe')}</button><button class="btn o sm" data-a="ex">${X('Try an example', 'Jaribu mfano')}</button></div><div id="res" style="display:contents">${r.res || ''}</div>` +
      ((D.alerts.alerts || []).length ? `<span class="grp">${X('Recent official warnings', 'Tahadhari rasmi za karibuni')}</span><div class="card">${D.alerts.alerts.map(a => `<a class="row" href="${esc(a.url)}" target="_blank" rel="noopener" style="align-items:center"><span class="rt"><span class="t" style="font-size:14px">${esc(a.title)}</span><span class="m">${esc(a.org)}${a.date ? ' · ' + esc(fmt(parse(a.date))) : ''}</span></span><span class="chev">${ic('ext', 16)}</span></a>`).join('')}</div>` : '') };
  },
  more(r) {
    const mr = (a, v, icon, ti, s, bg, fg) => `<button class="row" data-a="${a}" data-v="${esc(v)}" style="align-items:center">${lg(icon, bg || '#f0f1f5', fg || '#3a4058', 38)}<span class="rt"><span class="t">${esc(ti)}</span><span class="m">${esc(s)}</span></span>${CHEV}</button>`;
    return { title: X('More', 'Zaidi'), body:
      `<span class="grp">${X('Find more work', 'Pata kazi zaidi')}</span><div class="card">` + mr('go', 'sites', 'globe', X('Online job sites', 'Tovuti za kazi'), X('BrighterMonday, Ajira and more', 'BrighterMonday, Ajira na zaidi'), '#e3f6ee', '#08704f') + mr('go', 'saved', 'save', X('Saved jobs', 'Kazi zilizohifadhiwa'), saved.length + X(' saved', ' zimehifadhiwa'), '#eef1fe', '#2346e8') + '</div>' +
      `<span class="grp">${X('For employers', 'Kwa waajiri')}</span><div class="card">` + mr('go', 'post', 'plus', X('Post a job', 'Tangaza kazi'), X('Upload a PDF, Excel or photo', 'Pakia PDF, Excel au picha'), '#fff3d6', '#9a6400') + '</div>' +
      `<span class="grp">${X('App', 'Programu')}</span><div class="card">` + mr('lang', '', 'globe', X('Language', 'Lugha'), L ? 'Kiswahili · tap for English' : 'English · tap for Kiswahili') +
      (C.MPESA_TILL ? mr('go', 'support', 'heart', X('Support Job Zako', 'Saidia Job Zako'), X('Donate to keep it free', 'Changia ibaki bure'), '#fff0ee', '#e0432f') : '') +
      mr('go', 'terms', 'info', X('Terms and safety', 'Masharti na usalama'), X('Disclaimer and safety tips', 'Ilani na vidokezo vya usalama')) + mr('go', 'contact', 'phone', X('Contact us', 'Wasiliana nasi'), C.SUPPORT_PHONE || '') + '</div>' +
      `<span class="note" style="text-align:center">Job Zako v2 · ${X('Made in Kenya', 'Imetengenezwa Kenya')}</span>` };
  },
  saved(r) {
    const l = sortJobs(D.jobs.jobs.filter(j => saved.includes(j.id)));
    return { title: X('Saved jobs', 'Kazi zilizohifadhiwa'), body: jobList(l) || empty(X('Tap the bookmark on a job to save it here.', 'Gusa alama ya kuhifadhi kwenye kazi ili ihifadhiwe hapa.')) };
  },
  sites(r) {
    const g = (title, list) => `<span class="grp">${esc(title)}</span><div class="card">${list.map(([n, w, d]) => `<a class="row" href="https://${d}" target="_blank" rel="noopener" style="align-items:center"><span class="rt"><span class="t">${n}</span><span class="m">${w} · ${d}</span></span><span class="chev">${ic('ext', 16)}</span></a>`).join('')}</div>`;
    return { title: X('Online job sites', 'Tovuti za kazi'), body: `<div class="info">${ic('shieldok')}${X('Genuine sites are free to join. Never pay for an account or a job.', 'Tovuti halali ni bure kujiunga. Usilipe kwa akaunti au kazi.')}</div>` +
      g(X('Official government sites', 'Tovuti rasmi za serikali'), [['PSC Jobs', X('National government jobs', 'Kazi za serikali kuu'), 'psckjobs.go.ke'], ['NEA', X('Overseas jobs and agencies', 'Kazi za ng’ambo na mawakala'), 'www.neaims.go.ke'], ['Ajira Digital', X('Free online work training', 'Mafunzo ya kazi mtandaoni'), 'ajira.go.ke'], ['Kenya Foreign Affairs', X('Embassies and labour offices abroad', 'Balozi na ofisi za kazi nje'), 'www.mfa.go.ke']]) +
      g(X('Job sites in Kenya', 'Tovuti za kazi Kenya'), [['BrighterMonday', X('Private sector jobs', 'Kazi za sekta binafsi'), 'www.brightermonday.co.ke'], ['MyJobMag', X('Jobs and company info', 'Kazi na habari za kampuni'), 'www.myjobmag.co.ke'], ['Fuzu', X('Jobs and short courses', 'Kazi na kozi fupi'), 'www.fuzu.com']]) +
      g(X('International organisations', 'Mashirika ya kimataifa'), [['UN Careers', X('United Nations jobs', 'Kazi za Umoja wa Mataifa'), 'careers.un.org'], ['UN Volunteers', X('Paid volunteer placements', 'Nafasi za kujitolea zenye posho'), 'www.unv.org']]) +
      g(X('Online work', 'Kazi mtandaoni'), [['Upwork', X('Freelance work', 'Kazi huru'), 'www.upwork.com'], ['Fiverr', X('Sell your skills online', 'Uza ujuzi wako'), 'www.fiverr.com'], ['LinkedIn Jobs', X('Remote and international jobs', 'Kazi za mbali na kimataifa'), 'www.linkedin.com/jobs']]) +
      `<span class="note">${X('These sites open outside Job Zako. We are not linked to them.', 'Tovuti hizi hufunguka nje ya Job Zako. Hatuhusiani nazo.')}</span>` };
  },
  terms(r) {
    return { title: X('Terms and safety', 'Masharti na usalama'), body:
      `<span class="grp">${X('Stay safe', 'Kuwa salama')}</span><div class="card">${GUIDE.map(g => `<div class="kv" style="justify-content:flex-start;gap:10px"><span style="color:#08704f">${ic('check', 16, 3)}</span><b style="text-align:left;font-weight:600">${esc(g[L])}</b></div>`).join('')}</div>` +
      `<span class="grp">${X('Disclaimer', 'Ilani')}</span><div class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px">${TERMS.map(p => `<p class="p">${esc(p[L])}</p>`).join('')}</div>` };
  },
  contact(r) {
    return { title: X('Contact us', 'Wasiliana nasi'), body: `<div class="card"><div class="kv"><span>${X('Phone', 'Simu')}</span><b>${esc(C.SUPPORT_PHONE)}</b></div><div class="kv"><span>WhatsApp</span><b>+${esc(C.WHATSAPP)}</b></div></div>`,
      foot: `<a class="btn" href="https://wa.me/${esc(C.WHATSAPP)}" target="_blank" rel="noopener">${X('Message us on WhatsApp', 'Tutumie ujumbe WhatsApp')}</a>` };
  },
  support(r) {
    return { title: X('Support Job Zako', 'Saidia Job Zako'), body: `<p class="p">${X('Job Zako is free and run by a small Kenyan team. A small gift helps keep jobs updated every day.', 'Job Zako ni bure na inaendeshwa na timu ndogo ya Kenya. Mchango mdogo husaidia kusasisha kazi kila siku.')}</p><div class="info">${ic('shieldok')}${X('This is optional. It does not affect any job or profile. Job Zako never asks for money to get a job.', 'Hii ni hiari. Haiathiri kazi wala wasifu. Job Zako haiombi pesa ili upate kazi.')}</div><div class="card"><div class="kv"><span>M-Pesa Till</span><b style="font-size:20px">${esc(C.MPESA_TILL)}</b></div><div class="kv"><span>${X('Name', 'Jina')}</span><b>${esc(C.MPESA_NAME)}</b></div></div><span class="note">${X('Check this name appears before you confirm.', 'Hakikisha jina hili linaonekana kabla ya kuthibitisha.')}</span>` };
  },
  post: r => postPage(r),
  postcheck: r => postCheck(r)
};

/* ---------- Social account names ---------- */
function handle(k, u) {
  try {
    const x = new URL(href(u)), seg = x.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    if (k === 'website') return x.hostname.replace(/^www\./, '');
    if (k === 'whatsapp') { const n = (seg[0] || x.searchParams.get('phone') || '').replace(/\D/g, ''); return n ? '+' + n : 'WhatsApp'; }
    if (k === 'facebook') { if (seg[0] === 'profile.php') return X('Facebook page', 'Ukurasa wa Facebook'); const s = ['pages', 'people', 'groups', 'p'].includes(seg[0]) ? seg[1] : seg[0]; return s ? '@' + s.replace(/^@/, '') : 'Facebook'; }
    if (k === 'linkedin') return seg[1] ? seg[1] : 'LinkedIn';
    if (k === 'youtube') return seg[0] && seg[0].startsWith('@') ? seg[0] : seg[1] || 'YouTube';
    return seg[0] ? '@' + seg[0].replace(/^@/, '') : SOC[k][L];
  } catch (e) { return String(u); }
}
const EMBASSIES = [['African Union careers', 'https://jobs.au.int/'], ['U.S. Embassy Nairobi', 'https://ke.usembassy.gov/embassy/jobs/'], ['British High Commission Nairobi', 'https://www.gov.uk/world/organisations/british-high-commission-nairobi/about/recruitment'], ['German Embassy Nairobi', 'https://nairobi.diplo.de/ke-en'], ['Embassy of Ireland', 'https://www.ireland.ie/en/kenya/nairobi/'], ['Royal Norwegian Embassy', 'https://www.norway.no/en/kenya/'], ['Embassy of Belgium', 'https://kenya.diplomatie.belgium.be/en/embassy-and-honorary-consulates/embassy-nairobi/job-openings'], ['Embassy of the Netherlands', 'https://www.netherlandsandyou.nl/web/kenya'], ['EU Delegation to Kenya', 'https://www.eeas.europa.eu/delegations/kenya_en'], ['Embassy of the Republic of Korea', 'https://overseas.mofa.go.kr/ke-en/index.do'], ['Embassy of Japan', 'https://www.ke.emb-japan.go.jp/itprtop_en/index.html']];

/* ---------- Agency row ---------- */
function agRow(a) {
  const nj = D.jobs.jobs.filter(j => j.agency === a.id && cat(j) === 'overseas' && openJob(j)).length;
  const so = a.website || Object.keys(a.socials || {}).length ? `<span class="d">${a.socials?.facebook ? FB : ''}${ic('web', 16)}</span>` : '';
  return `<button class="row" data-a="agency" data-v="${esc(a.id)}">${lg('bld')}<span class="rt"><span class="t">${esc(tc(a.name))}</span><span class="m">${esc([a.licence, a.service && tc(a.service)].filter(Boolean).join(' · '))}</span><span class="meta">${agBadge(a)}${nj ? `<span class="b blu">${nj} ${X(nj === 1 ? 'job' : 'jobs', 'kazi')}</span>` : ''}${so}</span></span>${CHEV}</button>`;
}

/* ---------- Words for safety pages ---------- */
const TERMS = [
  ['Job Zako only shows job adverts collected from public sources or posted by advertisers. We are not an employer, recruitment agency or government body.', 'Job Zako huonyesha tu matangazo ya kazi kutoka vyanzo vya umma au watangazaji. Sisi si mwajiri, wakala wa ajira wala shirika la serikali.'],
  ['We are not responsible for confirming that any job, employer or agency is real. An advert may be wrong, out of date or fake.', 'Hatuwajibiki kuthibitisha kuwa kazi, mwajiri au wakala ni wa kweli. Tangazo linaweza kuwa na makosa, limepitwa na wakati au bandia.'],
  ['Do your own checks before you apply or pay: confirm the agency on neaims.go.ke and the job with the employer. For jobs abroad, call or visit the embassy.', 'Fanya ukaguzi wako kabla ya kuomba au kulipa: thibitisha wakala kwenye neaims.go.ke na kazi kwa mwajiri. Kwa kazi za ng’ambo, piga simu au tembelea ubalozi.'],
  ['Some agencies ask for fees. Do not pay anyone until you have checked. Job Zako never asks jobseekers for money.', 'Baadhi ya mawakala huomba ada. Usimlipe mtu hadi umekagua. Job Zako haiombi pesa kutoka kwa wanaotafuta kazi.'],
  ['Any payment or agreement is between you and the advertiser. Job Zako is not responsible for any payment, loss or deal.', 'Malipo au makubaliano yoyote ni kati yako na mtangazaji. Job Zako haiwajibiki kwa malipo, hasara au makubaliano yoyote.']
];
const GUIDE = [
  ['Check the licence on neaims.go.ke', 'Kagua leseni kwenye neaims.go.ke'],
  ['Get a written contract and a receipt', 'Pata mkataba ulioandikwa na risiti'],
  ['Jobs abroad: confirm with the embassy', 'Kazi za ng’ambo: thibitisha na ubalozi'],
  ['Pay only a company account, never a personal M-Pesa', 'Lipa akaunti ya kampuni tu, si M-Pesa ya mtu binafsi'],
  ['Never pay to “reserve” a job', 'Usilipe “kuhifadhi” kazi'],
  ['Stop if they rush you or offer a tourist visa for work', 'Acha wakikuharakisha au wakikupa viza ya utalii kufanya kazi']
];
function warnSheet(goHref) {
  sheet(`<span class="wicon">${ic('shield', 24)}</span><h2>${X('Before you pay anyone', 'Kabla ya kumlipa mtu')}</h2>` +
    GUIDE.slice(0, 3).map(g => `<span class="li"><i>${ic('check', 15, 3)}</i>${esc(g[L])}</span>`).join('') +
    `<span class="note">${X('Job Zako is not responsible for any payment or deal.', 'Job Zako haiwajibiki kwa malipo au makubaliano yoyote.')}</span>` +
    (goHref ? `<button class="btn" data-a="payok" data-v="${esc(goHref)}">${X('I understand, continue', 'Nimeelewa, endelea')}</button><button class="btn o" data-a="x">${X('Go back', 'Rudi')}</button>` : `<button class="btn o" data-a="go" data-v="terms">${X('More safety tips', 'Vidokezo zaidi')}</button><button class="btn" data-a="x">${X('OK', 'Sawa')}</button>`));
}

/* ---------- Scam check ---------- */
const SIGNS = [
  [/\b(pay|send|deposit|fee|fees|lipa|tuma|ada)\b[^.]{0,60}(ksh|sh|kes|\d{3,}|m-?pesa|pesa)|(ksh|kes|sh)\.?\s?[\d,]{3,}[^.]{0,40}(fee|deposit|processing|registration|ada)/i, ['Asks you to pay a fee', 'Inakuomba ulipe ada']],
  [/tourist visa|visit(or)? visa|viza ya utalii/i, ['Work on a tourist or visit visa', 'Kazi kwa viza ya utalii']],
  [/urgent|hurry|today only|last chance|limited (slots|space)|only \d+ (slots|left)|haraka|leo tu|nafasi chache/i, ['Rushes you', 'Inakuharakisha']],
  [/no (interview|experience|papers|documents)|without (an )?interview|bila (mahojiano|uzoefu)/i, ['No interview or experience needed', 'Haihitaji mahojiano wala uzoefu']],
  [/passport copy|id copy|copy of (your )?(id|passport)|\botp\b|\bpin\b|sms code|nakala ya (kitambulisho|pasipoti)/i, ['Asks for ID copies or codes', 'Inaomba nakala za kitambulisho au misimbo']],
  [/guarantee|100%|hakika|hakikisho/i, ['Guarantees a job', 'Inakuhakikishia kazi']],
  [/bit\.ly|tinyurl|t\.me\/|wa\.me\/|chat\.whatsapp/i, ['Hidden or private chat link', 'Kiungo kilichofichwa au cha gumzo binafsi']],
  [/\b07\d{8}\b|\b01\d{8}\b|\+2547\d{8}/, ['A personal phone number', 'Nambari ya simu ya mtu binafsi']]
];
function scanResult(x) {
  const s = SIGNS.filter(r => r[0].test(x)).map(r => r[1][L]);
  if (!s.length) return `<div class="card"><div class="band ok">${ic('check', 18, 3)}${X('No warning signs found', 'Hakuna dalili za hatari')}</div><div class="kv"><b style="text-align:left;font-weight:500">${X('This does not prove the job is real. Still check the agency before you pay.', 'Hii haithibitishi kazi ni ya kweli. Bado kagua wakala kabla ya kulipa.')}</b></div></div>`;
  const lvl = s.length >= 2 ? X('High risk', 'Hatari kubwa') : X('Be careful', 'Kuwa makini');
  return `<div class="card"><div class="band bad">${esc(lvl)} · ${s.length} ${X(s.length > 1 ? 'warning signs' : 'warning sign', 'dalili za hatari')}</div>${s.map(z => `<div class="kv" style="justify-content:flex-start;gap:10px"><span style="color:#b3261e">${ic('x', 16, 3)}</span><b style="text-align:left">${esc(z)}</b></div>`).join('')}</div><span class="note">${X('Still check the agency before you pay anything.', 'Bado kagua wakala kabla ya kulipa chochote.')}</span>`;
}

/* ---------- Forms ---------- */
function sendToJZ(subject, text) {
  const wa = String(C.WHATSAPP || '').replace(/\D/g, '');
  if (wa) window.open(`https://wa.me/${wa}?text=${encodeURIComponent(subject + '\n\n' + text)}`, '_blank');
  else window.location.href = `mailto:${C.SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}
const PHONE_ID = /(\+?\d[\d\s-]{7,}\d)|\S+@\S+\.\S+/;
const PROFS = ['Driver', 'Heavy truck driver', 'Nurse', 'Caregiver', 'House help', 'Cook or chef', 'Waiter', 'Hotel room attendant', 'Cleaner', 'Security guard', 'Mason', 'Carpenter', 'Plumber', 'Electrician', 'Welder', 'Mechanic', 'Painter', 'Tailor', 'Hairdresser', 'Farm worker', 'Teacher', 'Accountant', 'Salesperson', 'Shop attendant', 'Warehouse worker', 'Forklift operator', 'Machine operator', 'Computer and IT', 'Other'];
const COUNTIES = 'Baringo,Bomet,Bungoma,Busia,Elgeyo-Marakwet,Embu,Garissa,Homa Bay,Isiolo,Kajiado,Kakamega,Kericho,Kiambu,Kilifi,Kirinyaga,Kisii,Kisumu,Kitui,Kwale,Laikipia,Lamu,Machakos,Makueni,Mandera,Marsabit,Meru,Migori,Mombasa,Murang’a,Nairobi,Nakuru,Nandi,Narok,Nyamira,Nyandarua,Nyeri,Samburu,Siaya,Taita-Taveta,Tana River,Tharaka-Nithi,Trans Nzoia,Turkana,Uasin Gishu,Vihiga,Wajir,West Pokot'.split(',');
const opt = (xs, v) => xs.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
const fld = (id, label, extra = '', v = '') => `<label class="f">${esc(label)}<input class="field" id="${id}" ${extra} value="${esc(v)}"></label>`;
const tick = (name, x, on) => `<label class="tick"><input type="checkbox" name="${name}" value="${esc(x)}"${on ? ' checked' : ''}>${esc(x)}</label>`;
function formErr(msg) { const e = $('ferr'); if (!e) return toast(msg); e.textContent = msg; e.hidden = false; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
const val = id => ($(id)?.value || '').trim();
const ticks = name => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(x => x.value);
const LEARN = ['On the job', 'Apprenticeship', 'Family business', 'Self-taught', 'Training course'];

function profileForm(top) {
  return { title: X('Workers', 'Wafanyakazi'), body: top +
    `<div class="info">${ic('shieldok')}${X('Free. No certificate needed: experience counts. Your number is never shown.', 'Bure. Huhitaji cheti: uzoefu unatosha. Nambari yako haionyeshwi.')}</div>` +
    fld('p1', X('First name', 'Jina la kwanza'), 'autocomplete="given-name" maxlength="30"') +
    `<label class="f">${X('Profession', 'Taaluma')}<select class="field" id="p2">${opt(PROFS)}</select></label>` + fld('p2o', X('If other, write it here', 'Kama ni nyingine, andika hapa'), 'maxlength="40"') +
    `<div class="g2">${fld('p3', X('Years of experience', 'Miaka ya uzoefu'), 'type="number" min="0" max="50" inputmode="numeric"')}<label class="f">${X('County', 'Kaunti')}<select class="field" id="p4">${opt(COUNTIES)}</select></label></div>` +
    `<div class="f">${X('How did you learn your work?', 'Ulijifunzaje kazi yako?')}<div class="ticks">${LEARN.map(x => tick('learned', x)).join('')}</div></div>` +
    fld('p5', X('Certificates (optional)', 'Vyeti (si lazima)'), 'placeholder="KCSE, trade test, driving licence…"') + fld('p6', X('Top skills', 'Ujuzi mkuu'), 'maxlength="100"') + fld('p7', X('Languages', 'Lugha'), '', 'English, Swahili') +
    `<div class="g2"><label class="f">${X('Where do you want to work?', 'Unataka kazi wapi?')}<select class="field" id="p8">${opt(['Kenya', 'Abroad', 'Kenya or abroad'])}</select></label><label class="f">${X('Valid passport', 'Pasipoti halali')}<select class="field" id="p9">${opt(['No', 'Yes'])}</select></label></div>` +
    `<label class="f">${X('About me (no phone numbers)', 'Kuhusu mimi (bila nambari za simu)')}<textarea class="field" id="p10" rows="3" maxlength="300"></textarea></label>` +
    fld('p11', X('Your phone (for Job Zako only, never shown)', 'Simu yako (kwa Job Zako pekee, haionyeshwi)'), 'type="tel" inputmode="tel"') +
    `<label class="check"><input type="checkbox" id="p12"><span>${X('I am 18 or over. I agree to this profile (without my number) being shown on Job Zako.', 'Nina miaka 18 au zaidi. Nakubali wasifu huu (bila nambari yangu) uonyeshwe Job Zako.')}</span></label><div id="ferr" class="err" hidden></div>`,
    foot: `<button class="btn" data-a="sendprofile">${X('Send for checking', 'Tuma kwa ukaguzi')}</button>` };
}

/* ---------- CV maker ---------- */
let cv = store.get('cv', null) || { name: '', prof: '', phone: '', email: '', county: '', summary: '', jobs: [{}], skills: '', langs: 'English, Swahili', learned: [], edu: [{}], certs: '', refs: '' };
const saveCV = () => store.set('cv', cv);
const CVSTEPS = [['About you', 'Kuhusu wewe'], ['Work experience', 'Uzoefu wa kazi'], ['Skills', 'Ujuzi'], ['Education', 'Elimu']];
function readCV(step) {
  if (step === 0) Object.assign(cv, { name: val('c_name'), prof: val('c_prof'), phone: val('c_phone'), email: val('c_email'), county: val('c_county'), summary: val('c_sum') });
  if (step === 1) cv.jobs = cv.jobs.map((_, i) => ({ title: val('cj_t' + i), emp: val('cj_e' + i), from: val('cj_f' + i), to: val('cj_o' + i), did: val('cj_d' + i) }));
  if (step === 2) Object.assign(cv, { skills: val('c_sk'), langs: val('c_lang'), learned: ticks('cvlearn') });
  if (step === 3) { cv.edu = cv.edu.map((_, i) => ({ school: val('ce_s' + i), award: val('ce_a' + i), year: val('ce_y' + i) })); Object.assign(cv, { certs: val('c_cert'), refs: val('c_ref') }); }
  saveCV();
}
function cvPage(r) {
  const s = r.step || 0, bar = `<div class="steps" style="grid-template-columns:repeat(4,1fr)">${CVSTEPS.map((_, i) => `<span class="${i <= s ? 'on' : ''}"></span>`).join('')}</div>`;
  const h = `<p class="h3">${X('Step', 'Hatua')} ${s + 1} ${X('of', 'kati ya')} 4 · ${CVSTEPS[s][L]}</p>` + bar;
  let b = '';
  if (s === 0) b = fld('c_name', X('Full name', 'Jina kamili'), 'autocomplete="name"', cv.name) + fld('c_prof', X('Your profession', 'Taaluma yako'), 'placeholder="e.g. Heavy truck driver"', cv.prof) +
    `<div class="g2">${fld('c_phone', X('Phone', 'Simu'), 'type="tel" inputmode="tel"', cv.phone)}<label class="f">${X('County', 'Kaunti')}<select class="field" id="c_county"><option></option>${opt(COUNTIES, cv.county)}</select></label></div>` +
    fld('c_email', X('Email (optional)', 'Barua pepe (si lazima)'), 'type="email" inputmode="email"', cv.email) +
    `<label class="f">${X('About you in 2 lines', 'Kuhusu wewe kwa mistari 2')}<textarea class="field" id="c_sum" rows="3" maxlength="300" placeholder="${X('Careful, hardworking driver with 8 years on long routes.', 'Dereva makini na mchapakazi mwenye uzoefu wa miaka 8.')}">${esc(cv.summary)}</textarea></label>`;
  if (s === 1) b = cv.jobs.map((j, i) => `<div class="card"><div class="ej"><div style="display:flex;justify-content:space-between;align-items:center"><b>${X('Job', 'Kazi')} ${i + 1}</b>${cv.jobs.length > 1 ? `<button class="ib" data-a="cvdel" data-v="jobs:${i}" aria-label="${X('Remove', 'Ondoa')}">${ic('trash', 17)}</button>` : ''}</div>` +
    fld('cj_t' + i, X('Job title', 'Cheo'), '', j.title) + fld('cj_e' + i, X('Employer', 'Mwajiri'), '', j.emp) + `<div class="g2">${fld('cj_f' + i, X('From', 'Kuanzia'), 'placeholder="Mar 2018"', j.from)}${fld('cj_o' + i, X('To', 'Hadi'), 'placeholder="' + X('Now', 'Sasa') + '"', j.to)}</div>` +
    `<label class="f">${X('What you did', 'Ulichofanya')}<textarea class="field" id="cj_d${i}" rows="3">${esc(j.did || '')}</textarea></label></div></div>`).join('') +
    `<button class="btn o sm" data-a="cvadd" data-v="jobs">${ic('plus', 17, 2.4)}${X('Add another job', 'Ongeza kazi nyingine')}</button><span class="note">${X('No certificate? Add what you learned on the job. It counts.', 'Huna cheti? Ongeza ulichojifunza kazini. Kinahesabika.')}</span>`;
  if (s === 2) b = `<label class="f">${X('Your skills', 'Ujuzi wako')}<textarea class="field" id="c_sk" rows="4" placeholder="${X('Long-distance driving, basic vehicle repair, cargo handling', 'Kuendesha safari ndefu, ukarabati mdogo wa magari')}">${esc(cv.skills)}</textarea></label>` +
    fld('c_lang', X('Languages', 'Lugha'), '', cv.langs) + `<div class="f">${X('How did you learn your work?', 'Ulijifunzaje kazi yako?')}<div class="ticks">${LEARN.map(x => tick('cvlearn', x, (cv.learned || []).includes(x))).join('')}</div></div>`;
  if (s === 3) b = cv.edu.map((e, i) => `<div class="card"><div class="ej"><div style="display:flex;justify-content:space-between;align-items:center"><b>${X('School or college', 'Shule au chuo')} ${i + 1}</b>${cv.edu.length > 1 ? `<button class="ib" data-a="cvdel" data-v="edu:${i}" aria-label="${X('Remove', 'Ondoa')}">${ic('trash', 17)}</button>` : ''}</div>` +
    fld('ce_s' + i, X('Name', 'Jina'), '', e.school) + `<div class="g2">${fld('ce_a' + i, X('Award', 'Tuzo'), 'placeholder="KCSE, Diploma…"', e.award)}${fld('ce_y' + i, X('Year', 'Mwaka'), 'inputmode="numeric"', e.year)}</div></div></div>`).join('') +
    `<button class="btn o sm" data-a="cvadd" data-v="edu">${ic('plus', 17, 2.4)}${X('Add another', 'Ongeza nyingine')}</button>` +
    fld('c_cert', X('Certificates and licences (optional)', 'Vyeti na leseni (si lazima)'), 'placeholder="Class CE licence, First aid…"', cv.certs) +
    `<label class="f">${X('Referees (optional)', 'Wadhamini (si lazima)')}<textarea class="field" id="c_ref" rows="3" placeholder="${X('Name, job, phone. Or leave empty for “Available on request”.', 'Jina, kazi, simu. Au acha wazi.')}">${esc(cv.refs)}</textarea></label>`;
  return { title: X('CV maker', 'Tengeneza CV'), body: h + b + `<div id="ferr" class="err" hidden></div>`,
    foot: (s > 0 ? `<button class="btn o" data-a="cvstep" data-v="${s - 1}">${X('Back', 'Rudi')}</button>` : '') + `<button class="btn w2" data-a="cvstep" data-v="${s + 1}">${s < 3 ? X('Next: ', 'Ifuatayo: ') + CVSTEPS[s + 1][L] : X('See my CV', 'Ona CV yangu')}</button>` };
}
function cvHTML() {
  const jobs = cv.jobs.filter(j => j.title || j.emp), edu = cv.edu.filter(e => e.school || e.award);
  return `<div class="cvp"><h2>${esc(cv.name || X('Your name', 'Jina lako'))}</h2><span>${esc([cv.prof, cv.county, cv.phone, cv.email].filter(Boolean).join(' · '))}</span><hr>` +
    (cv.summary ? `<span>${esc(cv.summary)}</span>` : '') +
    (jobs.length ? `<h4>${X('WORK EXPERIENCE', 'UZOEFU WA KAZI')}</h4>` + jobs.map(j => `<span><b>${esc(j.title)}</b>${j.emp ? ', ' + esc(j.emp) : ''}${j.from || j.to ? ' · ' + esc(j.from || '') + ' – ' + esc(j.to || X('now', 'sasa')) : ''}</span>${j.did ? `<span>${esc(j.did)}</span>` : ''}`).join('') : '') +
    (cv.skills ? `<h4>${X('SKILLS', 'UJUZI')}</h4><span>${esc(cv.skills)}</span>` : '') + ((cv.learned || []).length ? `<span>${X('Learned through: ', 'Nilijifunza kupitia: ')}${esc(cv.learned.join(', '))}</span>` : '') +
    (cv.langs ? `<h4>${X('LANGUAGES', 'LUGHA')}</h4><span>${esc(cv.langs)}</span>` : '') +
    (edu.length ? `<h4>${X('EDUCATION', 'ELIMU')}</h4>` + edu.map(e => `<span>${esc([e.award, e.school, e.year].filter(Boolean).join(', '))}</span>`).join('') : '') +
    (cv.certs ? `<h4>${X('CERTIFICATES AND LICENCES', 'VYETI NA LESENI')}</h4><span>${esc(cv.certs)}</span>` : '') +
    `<h4>${X('REFEREES', 'WADHAMINI')}</h4><span style="white-space:pre-line">${esc(cv.refs || X('Available on request', 'Watapatikana wakihitajika'))}</span></div>`;
}
function cvView() {
  return { title: X('Your CV', 'CV yako'), body: cvHTML() + `<span class="note" style="text-align:center">${X('Saved on your phone only', 'Imehifadhiwa kwenye simu yako pekee')}</span>`,
    foot: `<button class="btn o" data-a="cvstep" data-v="0">${X('Edit', 'Hariri')}</button><button class="btn w2" data-a="cvpdf">${ic('dl', 18, 2.4)}${X('Download PDF', 'Pakua PDF')}</button>` };
}
function loadScript(src) {
  return new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
}
async function makePDF() {
  await loadScript('lib/jspdf.umd.min.js');
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 18; let y = 22;
  const line = (txt, size = 10, bold = false, gap = 5) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size);
    for (const l of doc.splitTextToSize(String(txt), W - 2 * M)) { if (y > 280) { doc.addPage(); y = 20; } doc.text(l, M, y); y += size * 0.45; }
    y += gap - size * 0.45 + 2;
  };
  const head = h => { y += 2; doc.setTextColor(35, 70, 232); line(h, 10, true, 3); doc.setTextColor(17, 22, 40); };
  doc.setTextColor(17, 22, 40); line(cv.name || 'CV', 20, true, 4);
  doc.setTextColor(91, 97, 120); line([cv.prof, cv.county, cv.phone, cv.email].filter(Boolean).join('  ·  '), 10, false, 3);
  doc.setDrawColor(35, 70, 232); doc.setLineWidth(0.6); doc.line(M, y, W - M, y); y += 6; doc.setTextColor(17, 22, 40);
  if (cv.summary) line(cv.summary, 10.5);
  const jobs = cv.jobs.filter(j => j.title || j.emp);
  if (jobs.length) { head(X('WORK EXPERIENCE', 'UZOEFU WA KAZI')); jobs.forEach(j => { line(`${j.title || ''}${j.emp ? ', ' + j.emp : ''}`, 11, true, 1); if (j.from || j.to) line(`${j.from || ''} – ${j.to || X('now', 'sasa')}`, 9.5, false, 1); if (j.did) line(j.did, 10, false, 4); else y += 2; }); }
  if (cv.skills) { head(X('SKILLS', 'UJUZI')); line(cv.skills); if ((cv.learned || []).length) line(X('Learned through: ', 'Nilijifunza kupitia: ') + cv.learned.join(', ')); }
  if (cv.langs) { head(X('LANGUAGES', 'LUGHA')); line(cv.langs); }
  const edu = cv.edu.filter(e => e.school || e.award);
  if (edu.length) { head(X('EDUCATION', 'ELIMU')); edu.forEach(e => line([e.award, e.school, e.year].filter(Boolean).join(', '), 10, false, 2)); }
  if (cv.certs) { head(X('CERTIFICATES AND LICENCES', 'VYETI NA LESENI')); line(cv.certs); }
  head(X('REFEREES', 'WADHAMINI')); line(cv.refs || X('Available on request', 'Watapatikana wakihitajika'));
  const name = 'CV ' + (cv.name || 'Job Zako').replace(/[^\w ]+/g, '').trim() + '.pdf';
  const FS = window.Capacitor?.Plugins?.Filesystem, SH = window.Capacitor?.Plugins?.Share;
  if (FS && SH && window.Capacitor.isNativePlatform?.()) {
    const data = doc.output('datauristring').split(',')[1];
    const f = await FS.writeFile({ path: name, data, directory: 'CACHE' });
    await SH.share({ title: name, files: [f.uri], dialogTitle: X('Save or send your CV', 'Hifadhi au tuma CV yako') });
  } else doc.save(name);
}

/* ---------- Post a job: upload and read ---------- */
let post = { mode: 'upload', file: null, fileName: '', jobs: [], co: {} };
const JOBWORDS = /officer|manager|driver|nurse|chef|cook|assistant|engineer|accountant|clerk|attendant|technician|teacher|cleaner|guard|waiter|waitress|operator|supervisor|mechanic|electrician|housekeeper|receptionist|caregiver|carer|plumber|welder|mason|carpenter|painter|cashier|sales|marketing|developer|analyst|coordinator|director|secretary|storekeeper|labourer|laborer|helper|maid|nanny|barista|bartender|butcher|baker|tailor|farm|agronomist|doctor|pharmacist|lecturer|tutor|intern|executive|administrator|consultant|specialist|associate|representative|agent|foreman|steward|porter|messenger|rider|loader|packer|fitter|surveyor|architect|designer|auditor|economist|statistician|planner|counsel|advocate|inspector|controller|registrar|librarian/i;
const DATE_RX = /(\d{1,2})(?:st|nd|rd|th)?[\s\/.-]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[\s\/.,-]+(\d{4})|(\d{4})-(\d{2})-(\d{2})|(\d{1,2})\/(\d{1,2})\/(\d{4})/i;
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function findDate(s) {
  const m = String(s || '').match(DATE_RX); if (!m) return '';
  const p = n => String(n).padStart(2, '0');
  if (m[1]) return `${m[3]}-${p(MON[m[2].toLowerCase().slice(0, 3)])}-${p(m[1])}`;
  if (m[4]) return `${m[4]}-${m[5]}-${m[6]}`;
  return `${m[9]}-${p(m[8])}-${p(m[7])}`;
}
const PAY_RX = /(ksh|kes|aed|qar|sar|omr|kwd|bhd|usd|eur|gbp|\$|£|€)\.?\s?([\d,]{3,}(?:\.\d+)?)|([\d,]{3,})\s?(ksh|kes|aed|qar|sar|omr|kwd|bhd|usd|eur|gbp)/i;
const findPay = s => { const m = String(s || '').match(PAY_RX); return m ? (m[1] ? m[1].toUpperCase() + ' ' + m[2] : m[4].toUpperCase() + ' ' + m[3]) : ''; };
function jobsFromRows(rows) {
  rows = rows.filter(r => r && r.some(c => String(c ?? '').trim()));
  if (!rows.length) return [];
  const HEAD = /title|position|job|vacanc|role|post|location|country|salary|pay|clos|deadline|require|qualif|duties/i;
  let hi = rows.findIndex(r => r.filter(c => HEAD.test(String(c ?? '')) && String(c).length < 40).length >= 2);
  if (hi < 0) return jobsFromText(rows.map(r => r.join('  ')).join('\n'));
  const H = rows[hi].map(c => String(c ?? '').toLowerCase());
  const col = rx => H.findIndex(h => rx.test(h));
  const ci = { t: col(/title|position|job|vacanc|role|post/), l: col(/location|country|city|town|county|station|place/), p: col(/pay|salary|wage|remuneration|mshahara/), c: col(/clos|deadline|due|apply by|end/), d: col(/desc|detail|duties|responsib|require|qualif/), n: col(/no\.? of|number|slots|posts|qty|quantity/) };
  return rows.slice(hi + 1).map(r => ({
    title: String(r[ci.t] ?? '').trim(), location: ci.l >= 0 ? String(r[ci.l] ?? '').trim() : '', pay: ci.p >= 0 ? String(r[ci.p] ?? '').trim() : '',
    closes: ci.c >= 0 ? (r[ci.c] instanceof Date ? r[ci.c].toISOString().slice(0, 10) : findDate(r[ci.c]) || String(r[ci.c] ?? '').trim()) : '',
    posts: ci.n >= 0 ? String(r[ci.n] ?? '').trim() : '', details: ci.d >= 0 ? String(r[ci.d] ?? '').trim() : ''
  })).filter(j => j.title);
}
function jobsFromText(text) {
  const lines = String(text).split(/\r?\n/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const close = findDate((text.match(/(clos|deadline|apply (by|before)|not later than)[^\n]{0,80}/i) || [''])[0]) || '';
  const loc = ((text.match(/(?:location|duty station|work station|country|based in)\s*[:\-]\s*([^\n,.;]{2,40})/i) || [])[1] || '').trim();
  const out = [], seen = new Set();
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
    const lab = l.match(/^(?:job title|position|post|vacancy|role)\s*[:\-]\s*(.{3,70})$/i);
    let title = lab ? lab[1] : '';
    if (!title) {
      l = l.replace(/^(\d{1,2}[.)]|[•\-–*])\s*/, '').replace(/\s*[-–(]\s*\d+\s*(posts?|positions?|vacanc\w*|slots?)\)?\s*$/i, '').replace(/\s*\((ref|job ref|advert)[^)]*\)\s*$/i, '');
      if (l.length >= 4 && l.length <= 60 && JOBWORDS.test(l) && !/[.!?]$/.test(l) && l.split(' ').length <= 8 && !/^(we|the|our|you|applicants|interested|candidates|must|should|please|send|apply)\b/i.test(l)) title = l;
    }
    if (!title) continue;
    title = title.replace(/[:\-–]+$/, '').trim();
    const k = title.toLowerCase(); if (seen.has(k)) continue; seen.add(k);
    const near = lines.slice(i, i + 6).join(' ');
    out.push({ title: tc(title), location: loc, pay: findPay(near), closes: findDate(near) || close, details: '' });
    if (out.length >= 30) break;
  }
  return out;
}
async function readFile(file) {
  const name = file.name.toLowerCase(), buf = await file.arrayBuffer();
  if (/\.(xlsx|xls|csv)$/.test(name)) {
    await loadScript('lib/xlsx.full.min.js');
    const wb = window.XLSX.read(buf, { type: 'array', cellDates: true });
    let jobs = [];
    for (const sn of wb.SheetNames) jobs = jobs.concat(jobsFromRows(window.XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true })));
    return jobs;
  }
  if (/\.pdf$/.test(name) || file.type === 'application/pdf') {
    await loadScript('lib/pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    let text = '';
    for (let p = 1; p <= Math.min(pdf.numPages, 15); p++) {
      const c = await (await pdf.getPage(p)).getTextContent();
      let lastY = null;
      for (const it of c.items) { const yy = Math.round(it.transform[5]); text += (lastY !== null && Math.abs(yy - lastY) > 3 ? '\n' : ' ') + it.str; lastY = yy; }
      text += '\n';
    }
    if (text.replace(/\s/g, '').length < 40) throw new Error('scanned');
    return jobsFromText(text);
  }
  if (/^image\//.test(file.type) || /\.(jpe?g|png|webp|heic)$/.test(name)) {
    await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
    const res = await window.Tesseract.recognize(file, 'eng');
    return jobsFromText(res.data.text || '');
  }
  throw new Error('type');
}
function postPage(r) {
  const up = post.mode === 'upload';
  const fileCard = post.fileName ? `<div class="card"><div class="row" style="align-items:center">${lg(/\.(xlsx|xls|csv)$/i.test(post.fileName) ? 'sheet' : /\.pdf$/i.test(post.fileName) ? 'file' : 'img', '#e3f6ee', '#08704f', 38)}<span class="rt"><span class="t" style="font-size:14px">${esc(post.fileName)}</span><span class="m" id="fstat">${post.reading ? X('Reading your file…', 'Tunasoma faili yako…') : post.err ? esc(post.err) : `${X('Read', 'Imesomwa')}: ${post.jobs.length} ${X(post.jobs.length === 1 ? 'job found' : 'jobs found', 'kazi zimepatikana')}`}</span></span>${post.reading ? '<span class="spin"></span>' : post.err ? `<span class="b amb">${X('Check', 'Kagua')}</span>` : `<span class="b ok">${ic('check', 13, 3)}${X('Ready', 'Tayari')}</span>`}</div></div>` : '';
  return { title: X('Post a job', 'Tangaza kazi'), body:
    `<div class="steps" style="grid-template-columns:repeat(3,1fr)"><span class="on"></span><span></span><span></span></div><p class="h3">${X('How do you want to add your jobs?', 'Ungependa kuongeza kazi vipi?')}</p>` +
    `<button class="opt" data-a="pmode" data-v="upload" aria-pressed="${up}">${lg('up', '', '', 40)}<span class="rt"><b style="font-size:15px">${X('Upload your advert', 'Pakia tangazo lako')}</b><small class="m" style="white-space:normal">${X('PDF, Excel or a photo. We fill in the form for you.', 'PDF, Excel au picha. Tunajaza fomu kwa ajili yako.')}</small></span></button>` +
    `<button class="opt" data-a="pmode" data-v="type" aria-pressed="${!up}">${lg('file', '', '', 40)}<span class="rt"><b style="font-size:15px">${X('Type it in', 'Andika mwenyewe')}</b><small class="m">${X('Fill in a short form yourself', 'Jaza fomu fupi mwenyewe')}</small></span></button>` +
    (up ? `<button class="drop" data-a="pick">${`<span class="lg" style="width:48px;height:48px">${ic('up', 24, 2.2)}</span>`}<b>${X('Tap to choose a file', 'Gusa kuchagua faili')}</b><span class="note">${X('One file can hold many jobs. Up to 10 MB.', 'Faili moja linaweza kuwa na kazi nyingi. Hadi MB 10.')}</span><span class="meta" style="justify-content:center"><span class="b gry">PDF</span><span class="b gry">Excel / CSV</span><span class="b gry">${X('Photo', 'Picha')}</span></span></button>` + fileCard +
      `<span class="note">${X('Excel is read best. Photos need a clear, straight picture. Check everything on the next page.', 'Excel husomwa vizuri zaidi. Picha ziwe wazi na zimenyooka. Kagua kila kitu ukurasa unaofuata.')}</span>` : ''),
    foot: `<button class="btn" data-a="pnext" ${up && (!post.fileName || post.reading) ? 'disabled' : ''}>${X('Next: check the jobs', 'Ifuatayo: kagua kazi')}</button>` };
}
function postCheck(r) {
  const co = post.co, ag = co.agency ? findAgency(co.agency) : null;
  const n = post.jobs.length;
  return { title: X('Check your jobs', 'Kagua kazi zako'), body:
    `<div class="steps" style="grid-template-columns:repeat(3,1fr)"><span class="on"></span><span class="on"></span><span></span></div>` +
    `<p class="h3">${post.mode === 'upload' && n ? X(`We found ${n} job${n > 1 ? 's' : ''} in your file`, `Tumepata kazi ${n} kwenye faili yako`) : X('Your jobs', 'Kazi zako')}</p>` +
    (post.mode === 'upload' ? `<span class="note">${n ? X('Check each one. Fix anything we read wrong.', 'Kagua kila moja. Rekebisha tulichosoma vibaya.') : X('We could not find jobs in the file. Type them in below.', 'Hatukupata kazi kwenye faili. Ziandike hapa chini.')}</span>` : '') +
    `<div class="card">${post.jobs.map((j, i) => `<div class="ej"><div style="display:flex;justify-content:space-between;align-items:center"><b>${X('Job', 'Kazi')} ${i + 1}</b><button class="ib" data-a="pdel" data-v="${i}" aria-label="${X('Remove', 'Ondoa')}">${ic('trash', 17)}</button></div>` +
      `<input class="field" id="pj_t${i}" placeholder="${X('Job title', 'Cheo')}" value="${esc(j.title)}"><div class="g2"><input class="field" id="pj_l${i}" placeholder="${X('Town or country', 'Mji au nchi')}" value="${esc(j.location)}"><input class="field" id="pj_p${i}" placeholder="${X('Pay a month', 'Mshahara')}" value="${esc(j.pay)}"></div>` +
      `<div class="g2"><input class="field" id="pj_c${i}" type="date" value="${esc(/^\d{4}-\d\d-\d\d$/.test(j.closes) ? j.closes : '')}" aria-label="${X('Closing date', 'Tarehe ya mwisho')}"><input class="field" id="pj_n${i}" placeholder="${X('Number of posts', 'Idadi ya nafasi')}" value="${esc(j.posts || '')}" inputmode="numeric"></div>` +
      `<textarea class="field" id="pj_d${i}" rows="2" placeholder="${X('Duties and requirements', 'Majukumu na mahitaji')}">${esc(j.details)}</textarea></div>`).join('')}</div>` +
    `<button class="btn o sm" data-a="padd">${ic('plus', 17, 2.4)}${X('Add a job', 'Ongeza kazi')}</button>` +
    `<span class="grp">${X('About you', 'Kuhusu wewe')}</span>` +
    `<label class="f">${X('Who are you?', 'Wewe ni nani?')}<select class="field" id="pc_type">${opt(['Kenyan company', 'NGO or charity', 'International organisation', 'Foreign employer', 'NEA-licensed agency', 'Individual employer', 'Government body'], co.type)}</select></label>` +
    fld('pc_name', X('Company or employer name', 'Jina la kampuni au mwajiri'), '', co.name) +
    fld('pc_agency', X('Hiring through which agency? (jobs abroad)', 'Kupitia wakala gani? (kazi za ng’ambo)'), 'data-in="agency" placeholder="' + X('Agency name or NEA licence no.', 'Jina la wakala au leseni ya NEA') + '"', co.agency) +
    `<div id="agchk">${co.agency ? (ag ? `<div class="card"><div class="kv"><span>${esc(tc(ag.name))}</span><b>${agBadge(ag)}</b></div></div>` : `<div class="err">${X('Not found on the NEA list. Jobs abroad must go through an NEA-licensed agency.', 'Haipo kwenye orodha ya NEA. Kazi za ng’ambo lazima zipitie wakala mwenye leseni ya NEA.')}</div>`) : ''}</div>` +
    `<div class="g2">${fld('pc_email', X('Work email', 'Barua pepe ya kazi'), 'type="email" inputmode="email"', co.email)}${fld('pc_phone', X('Phone', 'Simu'), 'type="tel" inputmode="tel"', co.phone)}</div>` +
    fld('pc_web', X('Company website', 'Tovuti ya kampuni'), '', co.web) + fld('pc_how', X('How to apply (link, email or office)', 'Jinsi ya kuomba (kiungo, barua pepe au ofisi)'), '', co.how) +
    `<div class="info">${ic('info')}${X('Job Zako checks every job before it goes live. We do not post jobs that charge workers a fee.', 'Job Zako hukagua kila kazi kabla ya kuwekwa. Hatuweki kazi zinazotoza wafanyakazi ada.')}</div>` +
    `<label class="check"><input type="checkbox" id="pc_ok"${co.ok ? ' checked' : ''}><span>${X('I confirm these details are true and I am allowed to advertise these jobs.', 'Nathibitisha maelezo haya ni ya kweli na nina ruhusa kutangaza kazi hizi.')}</span></label><div id="ferr" class="err" hidden></div>`,
    after() { const a = $('pc_agency'); if (a) a.oninput = () => { post.co.agency = a.value; const g = findAgency(a.value); $('agchk').innerHTML = a.value.trim().length < 3 ? '' : g ? `<div class="card"><div class="kv"><span>${esc(tc(g.name))}</span><b>${agBadge(g)}</b></div></div>` : `<div class="err">${X('Not found on the NEA list yet. Check the spelling or licence number.', 'Bado haipo kwenye orodha ya NEA. Kagua tahajia au nambari ya leseni.')}</div>`; }; },
    foot: `<button class="btn o" data-a="back">${X('Back', 'Rudi')}</button><button class="btn w2" data-a="psend">${X('Send for approval', 'Tuma kwa idhini')}</button>` };
}
function readPost() {
  post.jobs = post.jobs.map((_, i) => ({ title: val('pj_t' + i), location: val('pj_l' + i), pay: val('pj_p' + i), closes: val('pj_c' + i), posts: val('pj_n' + i), details: val('pj_d' + i) }));
  post.co = { type: val('pc_type'), name: val('pc_name'), agency: val('pc_agency'), email: val('pc_email'), phone: val('pc_phone'), web: val('pc_web'), how: val('pc_how'), ok: $('pc_ok')?.checked };
}

/* ---------- Sheet and toast ---------- */
let tm;
function toast(x) { const e = $('toast'); ($('sheet').open ? $('sheet') : document.body).append(e); e.textContent = x; e.hidden = false; clearTimeout(tm); tm = setTimeout(() => e.hidden = true, 2800); }
function sheet(h) { $('sh').innerHTML = h; if (!$('sheet').open) $('sheet').showModal(); }
$('sheet').addEventListener('cancel', e => { e.preventDefault(); $('sheet').close(); });
$('sheet').addEventListener('close', () => document.body.append($('toast')));

/* ---------- Actions ---------- */
const A = {
  back() { back(); },
  home() { home(); },
  go(v) {
    const [p, a] = String(v).split(':');
    if (p === 'list') return go('list', { cat: a });
    if (p === 'req') return go('req', { id: a });
    if (p === 'cv' && cv.name) return go('cvview');
    if (p === 'post') post = { mode: 'upload', file: null, fileName: '', jobs: [], co: {} };
    go(p);
  },
  lang(v) { L = v === undefined || v === '' ? 1 - L : +v; store.set('lang', L); welcomeText(); if (!$('app').hidden) render($('main')?.scrollTop || 0); },
  splash() { $('splash').hidden = true; },
  start() { store.set('agreed', 1); $('welcome').hidden = true; $('app').hidden = false; render(); },
  x() { $('sheet').close(); },
  chip(v, el) { cur()[el.dataset.k] = v; render($('main').scrollTop); },
  seg(v, el) { const r = cur(); r[el.dataset.k] = v; r.q = ''; r.f = ''; render(); },
  job(v) { go('job', { id: v }); },
  agency(v) { if (v) go('agency', { id: v }); },
  worker(v) { go('worker', { id: v }); },
  warn() { warnSheet(); },
  save(v) { const i = saved.indexOf(v); i < 0 ? saved.push(v) : saved.splice(i, 1); store.set('saved', saved); toast(i < 0 ? X('Saved', 'Imehifadhiwa') : X('Removed from saved', 'Imeondolewa')); render($('main').scrollTop); },
  share(v) {
    const j = D.jobs.jobs.find(x => x.id === v), text = `${tc(j.title)} – ${tc(j.org || j.country || '')}. ${j.url || ''}\n(Job Zako)`;
    if (navigator.share) navigator.share({ title: tc(j.title), text }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  },
  report(v) { const j = D.jobs.jobs.find(x => x.id === v); sendToJZ('Job Zako: report a job', `Job ID: ${j.id}\n${j.title} – ${j.org || ''}\n${j.url || ''}\n\nWhat is wrong:\n`); },
  scan() { const x = val('msg'); if (!x) return $('msg').focus(); cur().msg = x; cur().res = scanResult(x); $('res').innerHTML = cur().res; $('res').scrollIntoView?.({ behavior: 'smooth', block: 'nearest' }); },
  ex() { $('msg').value = X('URGENT! Cashier jobs in Dubai, no interview. Send KSh 35,000 processing fee by M-Pesa today. You will travel on a tourist visa.', 'HARAKA! Kazi za keshia Dubai bila mahojiano. Tuma KSh 35,000 ada ya usajili kwa M-Pesa leo tu. Utasafiri kwa viza ya utalii.'); A.scan(); },
  sendreq(v) {
    if (!val('r1') || !val('r2') || !val('r4') || !val('r5')) return formErr(X('Fill in your name, company, contact and the job.', 'Jaza jina, kampuni, mawasiliano na kazi.'));
    sendToJZ('Job Zako: contact request for worker ' + v, `Worker ID: ${v}\nName: ${val('r1')}\nCompany or agency: ${val('r2')}\nNEA licence: ${val('r3') || '-'}\nContact: ${val('r4')}\nJob: ${val('r5')}`);
    back(); toast(X('Your request is ready to send', 'Ombi lako liko tayari kutumwa'));
  },
  sendprofile() {
    const prof = val('p2') === 'Other' ? val('p2o') : val('p2');
    if (!val('p1') || !prof || val('p3') === '' || !val('p11')) return formErr(X('Fill in your name, profession, years of experience and your phone.', 'Jaza jina, taaluma, miaka ya uzoefu na simu yako.'));
    if (PHONE_ID.test([val('p1'), val('p5'), val('p6'), val('p10')].join(' '))) return formErr(X('Remove phone numbers or emails from your details.', 'Ondoa nambari za simu au barua pepe kwenye maelezo.'));
    if (!$('p12').checked) return formErr(X('Tick the consent box.', 'Weka alama kwenye kisanduku cha idhini.'));
    sendToJZ('Job Zako: new worker profile', `First name: ${val('p1')}\nProfession: ${prof}\nYears: ${val('p3')}\nCounty: ${val('p4')}\nLearned: ${ticks('learned').join(', ') || '-'}\nCertificates: ${val('p5') || 'None'}\nSkills: ${val('p6')}\nLanguages: ${val('p7')}\nWants work in: ${val('p8')}\nPassport: ${val('p9')}\nAbout: ${val('p10')}\nPhone (private): ${val('p11')}\nConsent: yes, 18+`);
    toast(X('Thank you! Send the message so we can check it.', 'Asante! Tuma ujumbe ili tuukague.'));
  },
  cvstep(v) {
    const r = cur(), s = r.p === 'cv' ? (r.step || 0) : -1, n = +v;
    if (s >= 0) readCV(s);
    if (s === 0 && n > 0 && (!cv.name || !cv.prof)) return formErr(X('Fill in your name and profession.', 'Jaza jina na taaluma yako.'));
    if (n > 3) { stack.pop(); return go('cvview'); }
    if (r.p === 'cvview') { stack.pop(); return go('cv', { step: n }); }
    r.step = n; render();
  },
  cvadd(k) { readCV(cur().step); cv[k].push({}); saveCV(); render($('main').scrollTop + 300); },
  cvdel(v) { const [k, i] = v.split(':'); readCV(cur().step); cv[k].splice(+i, 1); saveCV(); render($('main').scrollTop); },
  async cvpdf(v, el) { el.disabled = true; try { await makePDF(); toast(X('Your CV is ready', 'CV yako iko tayari')); } catch (e) { toast(X('Could not make the PDF. Try again.', 'Imeshindwa kutengeneza PDF. Jaribu tena.')); } el.disabled = false; },
  pmode(v) { post.mode = v; render(); },
  pick() { const f = $('file'); f.value = ''; f.click(); },
  pnext() { if (post.mode === 'type' || !post.jobs.length) post.jobs = post.jobs.length ? post.jobs : [{ title: '', location: '', pay: '', closes: '', details: '' }]; go('postcheck'); },
  padd() { readPost(); post.jobs.push({ title: '', location: '', pay: '', closes: '', details: '' }); render($('main').scrollTop); },
  pdel(v) { readPost(); post.jobs.splice(+v, 1); render($('main').scrollTop); },
  async psend() {
    readPost();
    const jobs = post.jobs.filter(j => j.title), co = post.co;
    if (!jobs.length) return formErr(X('Add at least one job title.', 'Ongeza angalau cheo kimoja.'));
    if (!co.name || !(co.email || co.phone) || !co.how) return formErr(X('Fill in the employer name, a contact and how to apply.', 'Jaza jina la mwajiri, mawasiliano na jinsi ya kuomba.'));
    if (!co.ok) return formErr(X('Tick the box to confirm.', 'Weka alama kuthibitisha.'));
    const ag = co.agency ? findAgency(co.agency) : null;
    const text = `Employer: ${co.name} (${co.type})\nAgency: ${co.agency || '-'}${co.agency ? ' [NEA: ' + (ag ? agStatus(ag) + ', ' + ag.name : 'not found') + ']' : ''}\nEmail: ${co.email || '-'}\nPhone: ${co.phone || '-'}\nWebsite: ${co.web || '-'}\nHow to apply: ${co.how}\nFile: ${post.fileName || 'typed in'}\n\n` +
      jobs.map((j, i) => `${i + 1}. ${j.title}\n   Location: ${j.location || '-'}\n   Pay: ${j.pay || '-'}\n   Closes: ${j.closes || '-'}\n   Posts: ${j.posts || '-'}\n   ${j.details || ''}`).join('\n');
    sendToJZ(`Job Zako: ${jobs.length} new job${jobs.length > 1 ? 's' : ''} to approve`, text);
    const SH = window.Capacitor?.Plugins?.Share, FS = window.Capacitor?.Plugins?.Filesystem;
    if (post.file && SH && FS && window.Capacitor.isNativePlatform?.()) {
      sheet(`<span class="wicon" style="background:#e3f6ee;color:#08704f">${ic('check', 24, 3)}</span><h2>${X('Almost done', 'Karibu kumaliza')}</h2><p class="p">${X('Send the message in WhatsApp. Then send us your original file too, so we can check it.', 'Tuma ujumbe WhatsApp. Kisha tutumie faili yako asili pia, ili tuikague.')}</p><button class="btn" data-a="pfile">${ic('share', 18)}${X('Send the file to Job Zako', 'Tuma faili kwa Job Zako')}</button><span class="note">${X('Choose WhatsApp, then Job Zako', 'Chagua WhatsApp, kisha Job Zako')} (${esc(C.SUPPORT_PHONE)})</span><button class="btn o" data-a="pdone">${X('Done', 'Nimemaliza')}</button>`);
    } else { A.pdone(); }
  },
  async pfile() {
    try {
      const FS = window.Capacitor.Plugins.Filesystem, SH = window.Capacitor.Plugins.Share;
      const b = new Uint8Array(await post.file.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
      const f = await FS.writeFile({ path: post.fileName.replace(/[^\w.\- ]+/g, '_'), data: btoa(s), directory: 'CACHE' });
      await SH.share({ title: post.fileName, files: [f.uri] });
    } catch (e) { toast(X('Could not share the file.', 'Imeshindwa kushiriki faili.')); }
  },
  pdone() { $('sheet').close(); post = { mode: 'upload', file: null, fileName: '', jobs: [], co: {} }; home(); toast(X('Thank you! We will check your jobs.', 'Asante! Tutakagua kazi zako.')); },
  payok(v) { okLinks.add(v); $('sheet').close(); if (/^(tel|mailto):/.test(v)) location.href = v; else window.open(v, '_blank'); }
};
const okLinks = new Set();
$('file').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 10 * 1024 * 1024) return toast(X('The file is bigger than 10 MB.', 'Faili ni kubwa kuliko MB 10.'));
  post.file = f; post.fileName = f.name; post.jobs = []; post.err = ''; post.reading = true; render($('main').scrollTop);
  try { post.jobs = await readFile(f); if (!post.jobs.length) post.err = X('No jobs found. You can type them on the next page.', 'Hakuna kazi zilizopatikana. Unaweza kuziandika ukurasa unaofuata.'); }
  catch (err) { post.err = err.message === 'scanned' ? X('This PDF is a scan. Upload a photo of it, or type the jobs.', 'PDF hii ni picha. Pakia picha yake, au andika kazi.') : err.message === 'type' ? X('Use a PDF, Excel, CSV or photo.', 'Tumia PDF, Excel, CSV au picha.') : X('Could not read this file. Photos need internet. You can type the jobs instead.', 'Imeshindwa kusoma faili hii. Picha zinahitaji mtandao. Unaweza kuandika kazi.'); }
  post.reading = false; if (cur().p === 'post') render($('main').scrollTop);
});
document.addEventListener('click', e => {
  const pw = e.target.closest('a[data-pw]');
  if (pw && !okLinks.has(pw.getAttribute('href'))) { e.preventDefault(); warnSheet(pw.getAttribute('href')); return; }
  const el = e.target.closest('[data-a]');
  if (el) { if (el.tagName === 'A') e.preventDefault(); A[el.dataset.a]?.(el.dataset.v ?? '', el); }
  else if (e.target === $('sheet')) $('sheet').close();
});
$('agree').onchange = e => $('start').disabled = !e.target.checked;
function welcomeText() {
  document.querySelectorAll('[data-t]').forEach(e => e.dataset.t === 's_h' ? e.innerHTML = t('s_h') : e.textContent = t(e.dataset.t));
  document.querySelectorAll('#welcome [data-a=lang]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === L)));
  $('wterms').innerHTML = TERMS.map(p => `<div class="kv"><b style="text-align:left;font-weight:500">${esc(p[L])}</b></div>`).join('');
}
A.splash = () => { $('splash').hidden = true; if (store.get('agreed', 0)) { $('app').hidden = false; render(); } else $('welcome').hidden = false; };

/* ---------- Start ---------- */
(async () => {
  welcomeText();
  const [jobs, agencies, alerts, workers] = await Promise.all([load('jobs'), load('agencies'), load('alerts'), load('workers')]);
  if (jobs) D.jobs = jobs; if (agencies) D.agencies = agencies; if (alerts) D.alerts = alerts; if (workers) D.workers = workers;
  if (!$('app').hidden) render($('main')?.scrollTop || 0);
})();
})();
