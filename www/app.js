/* Job Zako app, version 1. Plain JavaScript, no frameworks. */
(() => {
const C = window.JOBZAKO || {};
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = {
  get(k, d) { try { const v = localStorage.getItem('jz_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('jz_' + k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- Words in English and Kiswahili ---------- */
const T = {
  s_t1: ['Kazi Kenya', 'Kazi Kenya'], s_t2: ['Ng’ambo', 'Ng’ambo'], s_t3: ['Zero fees. Zero scams.', 'Bila ada. Bila utapeli.'],
  s_h: ['Your next <br>kazi starts <br><b>right here.</b>', 'Kazi yako <br>inayofuata <br><b>inaanzia hapa.</b>'],
  s_p: ['Real jobs in Kenya and abroad, updated every morning. Free, always.', 'Kazi halisi Kenya na ng’ambo, zinasasishwa kila asubuhi. Bure, daima.'],
  s_go: ['Start', 'Anza'],
  w_h: ['Find your next job, at home or abroad', 'Pata kazi yako ijayo, nyumbani au ng’ambo'],
  w_p: ['Government, county and overseas jobs in one place. Always free for jobseekers. Built in Kenya, for Kenyans.', 'Kazi za serikali, kaunti na ng’ambo mahali pamoja. Bure kwa wanaotafuta kazi. Imetengenezwa Kenya, kwa Wakenya.'],
  agree: ['I am 18 or over. I understand Job Zako does not confirm that jobs are real, and I will not pay any money before checking a job myself.', 'Nina miaka 18 au zaidi. Naelewa Job Zako haithibitishi kuwa kazi ni za kweli, na sitalipa pesa yoyote kabla ya kukagua kazi mwenyewe.'],
  read: ['Read the full notice', 'Soma ilani kamili'], start: ['Get started', 'Anza'],
  gov: ['Kenya jobs', 'Kazi Kenya'], over: ['Overseas', 'Ng’ambo'], wk: ['Workers', 'Wafanyakazi'], ag: ['Agencies', 'Mawakala'], chk: ['Scam check', 'Kagua'], more: ['More', 'Zaidi'],
  t_wk: ['Find workers', 'Pata wafanyakazi'], q_wk: ['Search profession or county', 'Tafuta taaluma au kaunti'], private: ['Private and NGO', 'Binafsi na NGO'],
  t_gov: ['Jobs in Kenya', 'Kazi nchini Kenya'], t_over: ['Overseas jobs', 'Kazi za ng’ambo'], t_ag: ['Check an agency', 'Kagua wakala'], t_chk: ['Scam check', 'Kagua ulaghai'], t_more: ['More ways to find work', 'Njia zaidi za kupata kazi'],
  q_gov: ['Search job, county or ministry', 'Tafuta kazi, kaunti au wizara'], q_over: ['Search job or country', 'Tafuta kazi au nchi'], q_ag: ['Agency name or licence number', 'Jina la wakala au nambari ya leseni'],
  upd: ['Updated', 'Imesasishwa'], today: ['today', 'leo'], yest: ['yesterday', 'jana'], new_n: ['new', 'mpya'], New: ['New', 'Mpya'],
  all: ['All', 'Zote'], national: ['National', 'Kitaifa'], county: ['County', 'Kaunti'], state: ['State corporations', 'Mashirika'], soon: ['Closing soon', 'Zinakaribia kufungwa'], saved: ['Saved', 'Zilizohifadhiwa'],
  free: ['Free to apply', 'Kuomba ni bure'], closes: ['Closes', 'Inafungwa'], closed: ['Closed', 'Imefungwa'], open: ['Open', 'Wazi'], days: ['days', 'siku'], noDate: ['Closing date not given', 'Tarehe ya mwisho haijatolewa'],
  advert: ['Advertised', 'Ilitangazwa'], apply: ['Open the official advert', 'Fungua tangazo rasmi'], share: ['Share', 'Shiriki'], save: ['Save', 'Hifadhi'], savedB: ['Saved', 'Imehifadhiwa'], report: ['Report this job', 'Ripoti kazi hii'], close: ['Close', 'Funga'],
  notgov: ['Job Zako is not a government agency. Always apply on the official site.', 'Job Zako si shirika la serikali. Omba kwenye tovuti rasmi kila wakati.'],
  nothing: ['Nothing matches. Try another word or filter.', 'Hakuna kilichopatikana. Jaribu neno au kichujio kingine.'],
  sample: ['Sample data: the first daily update has not run yet.', 'Data ya mfano: sasisho la kwanza la kila siku bado halijafanyika.'],
  offline: ['You are offline. Showing the jobs saved on your phone.', 'Huna mtandao. Unaona kazi zilizohifadhiwa kwenye simu yako.'],
  pay: ['Pay a month', 'Mshahara kwa mwezi'], ctr: ['Contract', 'Mkataba'], months: ['months', 'miezi'], house: ['Housing', 'Nyumba'], yes: ['Provided', 'Inatolewa'], no: ['Not provided', 'Haitolewi'],
  needs: ['You need', 'Unahitaji'], costs: ['Your costs', 'Gharama zako'], agency: ['Agency', 'Wakala'], lic: ['NEA licence', 'Leseni ya NEA'],
  confirm: ['Confirm this job is real', 'Thibitisha kazi hii ni ya kweli'],
  c1: ['Search the employer online. Check its own website and reviews.', 'Mtafute mwajiri mtandaoni. Angalia tovuti yake na maoni ya watu.'],
  c2: ['Confirm the agency and the job on neaims.go.ke.', 'Thibitisha wakala na kazi kwenye neaims.go.ke.'],
  c3: ['Call or visit the embassy of that country in Nairobi, or the Kenyan embassy there, to confirm the employer and visa.', 'Piga simu au tembelea ubalozi wa nchi hiyo Nairobi, au ubalozi wa Kenya huko, kuthibitisha mwajiri na viza.'],
  nopay: ['Do not pay any money until you have checked this job.', 'Usilipe pesa yoyote hadi umekagua kazi hii.'],
  contact: ['Contact the agency', 'Wasiliana na wakala'], copy: ['Copy message', 'Nakili ujumbe'], firstmsg: ['Copy this first message', 'Nakili ujumbe huu wa kwanza'],
  calc: ['What will I take home?', 'Nitabaki na pesa ngapi?'],
  valid: ['Licence valid', 'Leseni halali'], expired: ['Licence expired', 'Leseni imeisha'], notfound: ['Not on NEA list', 'Hayupo kwenye orodha ya NEA'], pending: ['Being verified by NEA', 'Inakaguliwa na NEA'],
  agnote: ['A licence is not a guarantee. Always confirm the job itself before you pay anything.', 'Leseni si hakikisho. Thibitisha kazi yenyewe kabla ya kulipa chochote.'],
  agnf: ['No agency with that name or number is on the NEA list we copied. It may be a spelling difference. Confirm on neaims.go.ke before you go further.', 'Hakuna wakala mwenye jina au nambari hiyo kwenye orodha ya NEA. Huenda ni tofauti ya tahajia. Thibitisha kwenye neaims.go.ke kabla ya kuendelea.'],
  agjobs: ['Jobs from this agency', 'Kazi kutoka kwa wakala huyu'], confirmNea: ['Confirm on neaims.go.ke', 'Thibitisha kwenye neaims.go.ke'],
  hidden: ['Jobs from agencies without a valid licence are hidden.', 'Kazi za mawakala wasio na leseni halali zimefichwa.'],
  chkp: ['Paste a job message from WhatsApp, TikTok or Facebook.', 'Bandika ujumbe wa kazi kutoka WhatsApp, TikTok au Facebook.'],
  scan: ['Check message', 'Kagua ujumbe'], example: ['Try an example', 'Jaribu mfano'],
  found: ['warning signs found', 'dalili za hatari zimepatikana'], none: ['No warning signs found. Still check the agency and the job before you pay anything.', 'Hakuna dalili zilizopatikana. Bado kagua wakala na kazi kabla ya kulipa chochote.'],
  warns: ['Recent official warnings', 'Tahadhari rasmi za hivi karibuni'],
  freeJoin: ['Genuine sites are free to join. Never pay anyone for an account or a job.', 'Tovuti halali ni bure kujiunga. Usimlipe mtu yeyote kwa akaunti au kazi.'],
  outside: ['These sites open outside Job Zako. We are not linked to them.', 'Tovuti hizi hufunguka nje ya Job Zako. Hatuhusiani nazo.'],
  notice: ['Disclaimer', 'Ilani'], guide: ['How to stay safe', 'Jinsi ya kuwa salama'], support: ['Support Job Zako', 'Saidia Job Zako'], contactUs: ['Contact us', 'Wasiliana nasi'], lang: ['Kiswahili', 'English'],
  copied: ['Copied', 'Imenakiliwa'], reported: ['Thank you. Your report email is ready to send.', 'Asante. Barua pepe ya ripoti iko tayari kutumwa.']
};
let L = store.get('lang', 0);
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

/* ---------- Dates ---------- */
const day0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const parse = s => { if (!s) return null; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
const fmt = d => d ? d.toLocaleDateString(L ? 'sw-KE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const daysTo = d => Math.round((day0(d) - day0(new Date())) / 864e5);
function status(j) {
  const c = parse(j.closes);
  if (!c) return { k: 'open', label: t('open'), cls: 'ok', due: t('noDate') };
  const n = daysTo(c);
  if (n < 0) return { k: 'closed', label: t('closed'), cls: 'grey', due: t('closed') + ' ' + fmt(c) };
  if (n <= 7) return { k: 'soon', label: t('soon'), cls: 'amb', due: n === 0 ? `${t('closes')} ${t('today')}` : (L ? `Inafungwa baada ya siku ${n}` : `Closes in ${n} ${n === 1 ? 'day' : 'days'}`) };
  return { k: 'open', label: t('open'), cls: 'ok', due: L ? `${t('closes')} ${fmt(c)}` : `Closes ${fmt(c)}` };
}
function isNew(j) { const p = parse(j.posted); return p && daysTo(p) >= -1; }
function updatedLine(u) {
  const d = u ? new Date(u) : null;
  if (!d || isNaN(d)) return '';
  const n = daysTo(d), time = d.toLocaleTimeString(L ? 'sw-KE' : 'en-GB', { hour: 'numeric', minute: '2-digit' });
  return `${t('upd')} ${n === 0 ? t('today') : n === -1 ? t('yest') : fmt(d)}, ${time}`;
}
const money = (n, c) => (c || '') + ' ' + Number(n).toLocaleString('en-KE');
const RATE = { AED: 35.4, QAR: 35.7, SAR: 34.7, OMR: 337, KWD: 422, BHD: 345, USD: 130, EUR: 140, GBP: 165, CAD: 95, KES: 1 };
const ksh = (n, c) => RATE[c] ? '≈ KSh ' + Math.round(n * RATE[c]).toLocaleString('en-KE') : '';

/* ---------- Icons ---------- */
const I = {
  gov: '<path d="M3 10L12 4l9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',
  over: '<path d="M3 14l18-9-6 16-3-7z"/>',
  ag: '<path d="M4 20V6l8-3v17M12 9h8v11M2 20h20M7 9h2M7 13h2M15 13h2M15 16h2"/>',
  chk: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  wk: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
};
const svg = (p, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const CHEV = `<span class="chev">${svg('<path d="M9 6l6 6-6 6"/>')}</span>`;
const EXT = `<span class="chev">${svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', 16)}</span>`;
const SEARCH = svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', 18);

/* ---------- State ---------- */
let tab = 'gov', filter = '', q = '';
let saved = store.get('saved', []);
const TILE = { private: ['#fff3e0', '#9a5400'], national: ['#eaefff', '#2346e8'], county: ['#e3f6ee', '#08704f'], state: ['#f1ecff', '#5b3cc4'], overseas: ['#fff1ee', '#c8261d'] };
const initials = s => (String(s).match(/\b[A-Z]/g) || [String(s)[0] || '?']).slice(0, 3).join('');
const agencyOf = j => D.agencies.agencies.find(a => a.id === j.agency || (a.licence && a.licence === j.agency) || a.name.toLowerCase() === String(j.agency || '').toLowerCase());
const agStatus = a => !a ? ['notfound', 'red'] : a.status === 'pending' ? ['pending', 'amb'] : a.status === 'valid' && (!a.expires || daysTo(parse(a.expires)) >= 0) ? ['valid', 'ok'] : ['expired', 'amb'];
const hit = (o, s) => !s || JSON.stringify(o).toLowerCase().includes(s);

/* ---------- Agency links ---------- */
const SOC = { website: ['Website', 'ti-world', '#2346e8'], facebook: ['Facebook', '', '#1877f2'], instagram: ['Instagram', '', '#c13584'], tiktok: ['TikTok', '', '#111628'], x: ['X', '', '#111628'], linkedin: ['LinkedIn', '', '#0a66c2'], youtube: ['YouTube', '', '#c4302b'], whatsapp: ['WhatsApp', '', '#128c3e'] };
const href = u => /^https?:/i.test(u) ? u : 'https://' + u;
function agencyLinks(a, small) {
  const list = [...(a.website ? [['website', a.website]] : []), ...Object.entries(a.socials || {})].filter(([k, u]) => SOC[k] && u);
  if (!list.length) return small ? '' : `<p class="s">${L ? 'Hatukupata tovuti wala kurasa za mitandao ya kijamii.' : 'No website or social media pages found yet.'}</p>`;
  return `<div class="row" style="gap:6px">${list.map(([k, u]) => `<a href="${esc(href(u))}" target="_blank" rel="noopener" data-pw class="pill" style="min-height:${small ? 32 : 44}px;padding:0 ${small ? 10 : 14}px;font-size:${small ? 12 : 14}px;display:inline-flex;align-items:center;text-decoration:none;color:${SOC[k][2]};border-color:${SOC[k][2]}33">${SOC[k][0]}</a>`).join('')}</div>`;
}

/* ---------- Header and tabs ---------- */
function header() {
  const titles = { gov: 't_gov', over: 't_over', wk: 't_wk', ag: 't_ag', chk: 't_chk', more: 't_more' };
  const qph = { gov: 'q_gov', over: 'q_over', ag: 'q_ag', wk: 'q_wk' }[tab];
  const src = tab === 'ag' ? D.agencies : tab === 'wk' ? D.workers : D.jobs;
  const newN = tab === 'gov' ? D.jobs.jobs.filter(j => j.type !== 'overseas' && isNew(j)).length : tab === 'over' ? D.jobs.jobs.filter(j => j.type === 'overseas' && isNew(j)).length : 0;
  const u = updatedLine(src && src.updated);
  $('hd').innerHTML = `<div class="htop"><div style="display:grid;gap:2px">${u && tab !== 'chk' && tab !== 'more' ? `<span class="upd"><i></i>${esc(u)}${newN ? ` · ${newN} ${t('new_n')}` : ''}</span>` : ''}<h2>${t(titles[tab])}</h2></div><button class="hbtn" data-a="lang">${t('lang')}</button></div>` +
    (qph ? `<label class="search">${SEARCH}<input id="q" type="search" placeholder="${esc(t(qph))}" aria-label="${esc(t(qph))}" value="${esc(q)}"></label>` : '');
  const qi = $('q'); if (qi) qi.oninput = () => { q = qi.value; body(); };
  const cur = tab === 'chk' ? 'more' : tab;
  $('nav').innerHTML = ['gov', 'over', 'wk', 'ag', 'more'].map(k => `<button data-a="tab" data-v="${k}" ${k === cur ? 'aria-current="page"' : ''}><span class="ic">${svg(I[k], 22)}</span>${t(k)}</button>`).join('');
}
function chips(list) { return `<div class="chips">${list.map(([v, x]) => `<button class="pill" data-a="f" data-v="${v}" aria-pressed="${filter === v}">${esc(x)}</button>`).join('')}</div>`; }
function notes() {
  let h = '';
  if (offline) h += `<div class="box warn" style="font-size:14px">${t('offline')}</div>`;
  if ((D.jobs.sample && (tab === 'gov' || tab === 'over')) || (D.agencies.sample && tab === 'ag')) h += `<div class="box okb" style="background:var(--ambbg);color:var(--amb)">${t('sample')}</div>`;
  return h;
}
function jobCard(j) {
  const st = status(j), [bg, fg] = TILE[j.type] || TILE.national;
  const ag = j.type === 'overseas' ? agencyOf(j) : null;
  const sub = j.type === 'overseas' ? `${esc(j.country)} · ${esc(ag ? ag.name : j.org)}` : esc(j.org);
  const pay = j.pay ? `<span class="pay">${esc(money(j.pay, j.currency))} <span class="s">${esc(ksh(j.pay, j.currency))}</span></span>` : '';
  return `<button class="card" data-a="job" data-v="${esc(j.id)}"><span class="tile" style="background:${bg};color:${fg}">${esc(initials(j.org).slice(0, 3))}</span><span class="b"><span class="row" style="gap:6px"><h3>${esc(j.title)}</h3>${isNew(j) ? `<span class="tag new">${t('New')}</span>` : ''}</span><span class="s">${sub}</span>${pay}<span class="row" style="gap:6px;margin-top:3px">${['national', 'county', 'state'].includes(j.type) ? `<span class="tag ok">${t('free')}</span>` : ''}<span class="s" style="font-weight:600;color:${st.k === 'soon' ? 'var(--red)' : 'var(--mute)'}">${esc(st.due)}</span></span></span>${CHEV}</button>`;
}
const sortJobs = a => a.sort((x, y) => (status(x).k === 'closed') - (status(y).k === 'closed') || String(y.posted).localeCompare(String(x.posted)));

const V = {
  gov() {
    const s = q.trim().toLowerCase();
    const list = sortJobs(D.jobs.jobs.filter(j => j.type !== 'overseas' && status(j).k !== 'closed' && hit(j, s) &&
      (!filter || (filter === 'soon' ? status(j).k === 'soon' : filter === 'saved' ? saved.includes(j.id) : j.type === filter))));
    return chips([['', t('all')], ['national', t('national')], ['county', t('county')], ['state', t('state')], ['private', t('private')], ['soon', t('soon')], ['saved', t('saved')]]) + notes() +
      `<button class="card" data-a="postjob" style="background:var(--soft);box-shadow:none"><span class="b"><h3 style="color:var(--blue)">${L ? 'Unaajiri? Tangaza kazi' : 'Hiring? Post a job'}</h3><span class="s">${L ? 'Kwa kampuni za Kenya, NGO na waajiri wa kimataifa' : 'For Kenyan companies, NGOs and international employers'}</span></span>${CHEV}</button>` +
      (list.map(jobCard).join('') || `<p class="empty">${t('nothing')}</p>`) + `<p class="s">${L ? 'Job Zako si shirika la serikali. Kazi za serikali: omba kwenye tovuti rasmi kila wakati.' : 'Job Zako is not a government agency. For government jobs, always apply on the official site.'}</p>`;
  },
  over() {
    const s = q.trim().toLowerCase();
    const all = D.jobs.jobs.filter(j => j.type === 'overseas' && status(j).k !== 'closed');
    const ok = all.filter(j => agStatus(agencyOf(j))[0] === 'valid');
    const countries = [...new Set(ok.map(j => j.country))].sort();
    const list = sortJobs(ok.filter(j => hit({ ...j, a: (agencyOf(j) || {}).name }, s) && (!filter || (filter === 'saved' ? saved.includes(j.id) : j.country === filter))));
    return chips([['', t('all')], ...countries.map(c => [c, c]), ['saved', t('saved')]]) + notes() +
      `<div class="box warn" style="font-size:14px;font-weight:600;color:var(--red)">${t('nopay')}</div>` +
      (list.map(jobCard).join('') || `<p class="empty">${t('nothing')}</p>`) + (all.length > ok.length ? `<p class="s">${t('hidden')}</p>` : '');
  },
  wk() {
    const s = q.trim().toLowerCase();
    const list = (D.workers.workers || []).filter(w => hit(w, s) && (!filter || (filter === 'abroad' ? /abroad|ng/i.test(w.wants || '') || /uae|qatar|saudi|oman|kuwait|bahrain|abroad/i.test(w.wants || '') : filter === 'exp' ? (w.learned || []).length : true)));
    return `<button class="go big" data-a="postprofile">${L ? 'Tangaza ujuzi wako' : 'Advertise your skills'}</button>` +
      `<p class="s">${L ? 'Ni bure. Nambari yako haionyeshwi. Mwajiri akiomba kuwasiliana nawe, Job Zako itakuuliza kwanza.' : 'Free. Your number is never shown. If an employer asks to contact you, Job Zako asks you first.'}</p>` +
      chips([['', t('all')], ['exp', L ? 'Uzoefu kazini' : 'Learned on the job'], ['abroad', L ? 'Tayari kwenda ng’ambo' : 'Ready to work abroad']]) +
      (D.workers.sample ? `<div class="box okb" style="background:var(--ambbg);color:var(--amb)">${L ? 'Wasifu wa mfano.' : 'Sample profiles.'}</div>` : '') +
      (list.map(w => `<button class="card" data-a="worker" data-v="${esc(w.id)}"><span class="tile" style="border-radius:50%;background:#ffe0d6;color:#9a3a22">${esc(String(w.name || '?')[0])}</span><span class="b"><h3>${esc(w.name)}, ${esc(w.profession)}</h3><span class="s">${esc(w.years)} ${L ? 'miaka' : 'years'} · ${esc(w.county)}</span><span class="row" style="gap:6px;margin-top:3px">${(w.learned || []).length ? `<span class="tag ok">${L ? 'Uzoefu kazini' : 'Learned on the job'}</span>` : ''}${w.certs ? `<span class="tag">${esc(w.certs)}</span>` : ''}</span></span>${CHEV}</button>`).join('') || `<p class="empty">${t('nothing')}</p>`) +
      `<p class="s">${L ? 'Maelezo yametolewa na wanaotafuta kazi wenyewe. Waajiri: thibitisha ujuzi kabla ya kuajiri.' : 'Details are given by the jobseekers themselves. Employers: check skills before you hire.'}</p>`;
  },
  ag() {
    const s = q.trim().toLowerCase();
    const list = D.agencies.agencies.filter(a => hit(a, s) && (!filter || agStatus(a)[0] === filter));
    let h = chips([['', t('all')], ['valid', t('valid')], ['pending', t('pending')], ['expired', t('expired')]]) + notes();
    if (s && !list.length) h += `<div class="box warn"><span class="tag red" style="justify-self:start">${t('notfound')}</span><p style="font-size:14px">${t('agnf')}</p><a class="ghost" style="display:flex;align-items:center;justify-content:center;text-decoration:none;color:var(--ink)" href="https://www.neaims.go.ke" target="_blank" rel="noopener">${t('confirmNea')}</a></div>`;
    h += list.slice(0, 200).map(a => { const [k, c] = agStatus(a); return `<div class="card" style="display:grid;gap:10px"><button data-a="agency" data-v="${esc(a.id)}" style="all:unset;cursor:pointer;display:flex;gap:12px;align-items:center"><span class="tile" style="border-radius:50%;background:var(--soft);color:var(--blue)">${esc(initials(a.name).slice(0, 2))}</span><span class="b" style="flex:1;display:grid;gap:3px"><h3>${esc(a.name)}</h3><span class="s">${esc([a.licence, a.office, a.service].filter(Boolean).join(' · '))}</span><span><span class="tag ${c}">${t(k)}${a.expires ? ' · ' + fmt(parse(a.expires)) : ''}</span></span></span>${CHEV}</button>${agencyLinks(a, true)}</div>`; }).join('');
    if (list.length > 200) h += `<p class="s">${L ? 'Tafuta ili kuona zaidi.' : 'Search to see more.'}</p>`;
    return h + `<p class="s">${t('agnote')}</p>`;
  },
  chk() {
    return `<div class="box"><label class="f">${t('chkp')}<textarea id="msg" rows="5"></textarea></label><div class="row"><button class="go" data-a="scan">${t('scan')}</button><button class="ghost" data-a="ex">${t('example')}</button></div><div id="res"></div></div>` +
      `<div class="box"><h3>${t('warns')}</h3>${D.alerts.alerts.map(a => `<a class="row" style="justify-content:space-between;text-decoration:none;color:var(--ink);padding:4px 0;flex-wrap:nowrap" href="${esc(a.url)}" target="_blank" rel="noopener"><span style="font-size:14px">${esc(a.title)}<br><span class="s">${esc(a.org)}${a.date ? ' · ' + esc(fmt(parse(a.date))) : ''}</span></span>${EXT}</a>`).join('') || `<p class="s">—</p>`}</div>`;
  },
  more() {
    const g = (title, list) => `<h3 style="padding:4px 4px 0;color:var(--mute);font-size:13px">${title}</h3><div class="box" style="padding:4px 16px;gap:0">${list.map(([n, w, d], i) => `<a class="row" style="flex-wrap:nowrap;gap:12px;padding:10px 0;text-decoration:none;color:var(--ink);${i < list.length - 1 ? 'border-bottom:1px solid #eef0f5' : ''}" href="https://${d}" target="_blank" rel="noopener"><span style="flex:1;display:grid"><b style="font-size:15px">${n}</b><span class="s">${w} · ${d}</span></span>${EXT}</a>`).join('')}</div>`;
    const big = (a, x, sub, bg, fg) => `<button class="card" data-a="${a}" style="background:${bg};box-shadow:none"><span class="b"><h3 style="color:${fg}">${x}</h3><span class="s">${sub}</span></span>${CHEV}</button>`;
    return big('scamtab', t('t_chk'), L ? 'Bandika ujumbe wa kazi tuone dalili za hatari' : 'Paste a job message to see warning signs', 'var(--redbg)', 'var(--red)') +
      big('postjob', L ? 'Tangaza kazi' : 'Post a job', L ? 'Kampuni za Kenya, NGO, mashirika ya kimataifa na waajiri wa nje' : 'Kenyan companies, NGOs, international organisations and foreign employers', 'var(--soft)', 'var(--blue)') +
      `<div class="box okb">${t('freeJoin')}</div>` +
      g(L ? 'Tovuti rasmi za serikali' : 'Official government sites', [['PSC Jobs', L ? 'Kazi za serikali kuu' : 'National government jobs', 'psckjobs.go.ke'], ['NEA', L ? 'Kazi za ng’ambo na mawakala' : 'Overseas jobs and agencies', 'www.neaims.go.ke'], ['Ajira Digital', L ? 'Mafunzo ya kazi mtandaoni' : 'Free online work training', 'ajira.go.ke']]) +
      g(L ? 'Tovuti za kazi Kenya' : 'Job sites in Kenya', [['BrighterMonday', L ? 'Kazi za sekta binafsi' : 'Private sector jobs', 'www.brightermonday.co.ke'], ['MyJobMag', L ? 'Kazi na habari za kampuni' : 'Jobs and company info', 'www.myjobmag.co.ke'], ['Fuzu', L ? 'Kazi na kozi fupi' : 'Jobs and short courses', 'www.fuzu.com']]) +
      g(L ? 'Kazi za ng’ambo: vyanzo rasmi' : 'Jobs abroad: official sources', [['NEA', L ? 'Kazi za ng’ambo zilizoidhinishwa na serikali' : 'Government-approved overseas jobs', 'www.neaims.go.ke'], ['Kenya Foreign Affairs', L ? 'Balozi za Kenya na ofisi za kazi nje' : 'Kenyan embassies and labour offices abroad', 'www.mfa.go.ke']]) +
      g(L ? 'Mashirika ya kimataifa' : 'International organisations', [['UN Careers', L ? 'Kazi za Umoja wa Mataifa' : 'United Nations jobs', 'careers.un.org'], ['UN Volunteers', L ? 'Nafasi za kujitolea zenye posho' : 'Paid volunteer placements', 'www.unv.org']]) +
      g(L ? 'Kazi mtandaoni' : 'Online work', [['Upwork', L ? 'Kazi huru kwa wateja wa kimataifa' : 'Freelance work for global clients', 'www.upwork.com'], ['Fiverr', L ? 'Uza ujuzi wako mtandaoni' : 'Sell your skills online', 'www.fiverr.com'], ['LinkedIn Jobs', L ? 'Kazi za mbali na za kimataifa' : 'Remote and international jobs', 'www.linkedin.com/jobs']]) +
      `<p class="s">${t('outside')}</p>` +
      `<div class="box" style="padding:6px 16px;gap:0">${[['guide', t('guide')], ['terms', t('notice')], ['contactus', t('contactUs')], ...(C.MPESA_TILL ? [['support', '♥ ' + t('support')]] : [])].map(([a, x], i, arr) => `<button data-a="${a}" style="border:0;background:none;text-align:left;padding:13px 0;font-weight:700;font-size:15px;display:flex;justify-content:space-between;${i < arr.length - 1 ? 'border-bottom:1px solid #eef0f5' : ''}">${x}${CHEV}</button>`).join('')}</div>` +
      `<p class="s" style="text-align:center">Job Zako v1 · ${L ? 'Imetengenezwa Kenya' : 'Made in Kenya'}</p>`;
  }
};
function body() { $('main').innerHTML = V[tab](); }
function draw() { document.documentElement.lang = L ? 'sw' : 'en'; header(); body(); }

/* ---------- Sheets ---------- */
let tm;
function toast(x) { const e = $('toast'); ($('sheet').open ? $('sheet') : document.body).append(e); e.textContent = x; e.hidden = false; clearTimeout(tm); tm = setTimeout(() => e.hidden = true, 2600); }
const stack = [];
function sheet(h) {
  if ($('sheet').open && $('sh').innerHTML) stack.push($('sh').innerHTML);
  $('sh').innerHTML = `<button class="x" data-a="x">${t('close')}</button>` + h;
  if (!$('sheet').open) $('sheet').showModal();
  $('sheet').scrollTop = 0;
}
function back() {
  if ($('sheet').open) { if (stack.length) { $('sh').innerHTML = stack.pop(); $('sheet').scrollTop = 0; } else $('sheet').close(); return true; }
  if (!$('app').hidden && tab === 'chk') { A.tab('more'); return true; }
  if (!$('app').hidden && tab !== 'gov') { A.tab('gov'); return true; }
  return false;
}
const App = window.Capacitor?.Plugins?.App;
if (App) App.addListener('backButton', () => { if (!back()) App.exitApp(); });
$('sheet').addEventListener('cancel', e => { e.preventDefault(); back(); });
const linkBtn = (href, x, cls = 'go big') => `<a data-pw class="${cls}" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="${esc(href)}" target="_blank" rel="noopener">${x}</a>`;
const PAYW = () => `<div class="box warn payw"><h3 style="color:var(--red)">${L ? '⚠ Kabla ya kulipa mtu au wakala yeyote' : '⚠ Before you pay any person or agency'}</h3><p style="font-size:14px">${L ? 'Baadhi ya mawakala huomba malipo. Usilipe chochote hadi umefanya ukaguzi wako: thibitisha leseni kwenye neaims.go.ke, thibitisha mwajiri, soma mkataba, na kwa kazi za ng’ambo wasiliana na ubalozi. Lipa tu kwa akaunti ya kampuni yenye risiti, kamwe si kwa M-Pesa ya mtu binafsi.' : 'Some agencies ask for payment. Do not pay anything until you have done your own checks: confirm the licence on neaims.go.ke, confirm the employer, read the contract, and for jobs abroad contact the embassy. Only pay a company account with a receipt, never a personal M-Pesa number.'}</p><p style="font-size:13px;font-weight:700">${L ? 'Job Zako haiwajibiki kwa malipo yoyote, hasara au makubaliano kati yako na mtangazaji.' : 'Job Zako is not responsible for any payment, loss or agreement between you and an advertiser.'}</p></div>`;
const findJob = id => D.jobs.jobs.find(j => j.id === id);

function jobSheet(j) {
  const st = status(j), p = parse(j.posted), ag = agencyOf(j);
  const top = `<span class="s" style="font-weight:600">${esc(j.type === 'overseas' ? (j.country + ' · ' + (j.org || '')) : j.org)}</span><h2>${esc(j.title)}</h2><div class="row"><span class="tag ${st.cls}">${esc(st.label)}</span>${isNew(j) ? `<span class="tag new">${t('New')}</span>` : ''}</div>`;
  const dates = `<dl class="kv">${p ? `<dt>${t('advert')}</dt><dd>${fmt(p)}</dd>` : ''}<dt>${t('closes')}</dt><dd>${esc(j.closes ? fmt(parse(j.closes)) : t('noDate'))}</dd>${j.county ? `<dt>${t('county')}</dt><dd>${esc(j.county)}</dd>` : ''}${j.needs ? `<dt>${t('needs')}</dt><dd>${esc(j.needs)}</dd>` : ''}${j.source ? `<dt>${L ? 'Chanzo' : 'Source'}</dt><dd>${esc(j.source)}</dd>` : ''}</dl>`;
  const actions = `<div class="grid2"><button class="ghost" data-a="save" data-v="${esc(j.id)}">${saved.includes(j.id) ? t('savedB') : t('save')}</button><button class="ghost" data-a="share" data-v="${esc(j.id)}">${t('share')}</button></div>`;
  if (j.type !== 'overseas') {
    return sheet(top + dates + PAYW() + (j.url ? linkBtn(j.url, t('apply')) : '') + `<p class="s">${t('notgov')}</p>` + actions + `<button class="ghost bad" data-a="report" data-v="${esc(j.id)}">${t('report')}</button>`);
  }
  const [k, c] = agStatus(ag);
  sheet(top + (j.pay ? `<div><span class="s">${t('pay')}</span><div class="big-n">${esc(money(j.pay, j.currency))}</div><span class="s">${esc(ksh(j.pay, j.currency))}</span></div>` : '') +
    `<dl class="kv">${j.months ? `<dt>${t('ctr')}</dt><dd>${esc(j.months)} ${t('months')}</dd>` : ''}${j.housing != null ? `<dt>${t('house')}</dt><dd>${t(j.housing ? 'yes' : 'no')}</dd>` : ''}${j.costs ? `<dt>${t('costs')}</dt><dd>${esc(j.costs)}</dd>` : ''}</dl>` + dates +
    (j.pay ? `<button class="ghost" data-a="calc" data-v="${esc(j.id)}">${t('calc')}</button>` : '') +
    `<div class="box"><dl class="kv"><dt>${t('agency')}</dt><dd>${esc(ag ? ag.name : j.agency || '—')}</dd><dt>${t('lic')}</dt><dd><span class="tag ${c}">${t(k)}</span></dd></dl></div>` +
    `<div class="box warn"><h3>${t('confirm')}</h3><ol class="steps"><li>${t('c1')}</li><li>${t('c2')}</li><li>${t('c3')}</li></ol></div>` +
    PAYW() +
    `<button class="go big" data-a="contact" data-v="${esc(j.id)}">${t('contact')}</button>` + (j.url ? linkBtn(j.url, t('apply'), 'ghost') : '') + actions + `<button class="ghost bad" data-a="report" data-v="${esc(j.id)}">${t('report')}</button>`);
}
let copyText = '';
function contactSheet(j) {
  const ag = agencyOf(j) || {};
  copyText = L ? `Hujambo, niliona tangazo lenu la kazi ya ${j.title} nchini ${j.country} kwenye Job Zako. Tafadhali nitumie jina la mwajiri, nambari yenu ya leseni ya NEA, mshahara, masharti ya mkataba na gharama zozote kwangu. Asante.` : `Hello, I saw your advert for ${j.title} in ${j.country} on Job Zako. Please share the employer's name, your NEA licence number, the salary, contract terms and any costs to me. Thank you.`;
  const contacts = [ag.phone && `<a data-pw class="ghost" style="display:flex;align-items:center;justify-content:center;text-decoration:none;color:var(--ink)" href="tel:${esc(ag.phone)}">${esc(ag.phone)}</a>`, ag.email && `<a data-pw class="ghost" style="display:flex;align-items:center;justify-content:center;text-decoration:none;color:var(--ink)" href="mailto:${esc(ag.email)}">${esc(ag.email)}</a>`, ag.website && linkBtn(ag.website.startsWith('http') ? ag.website : 'https://' + ag.website, esc(ag.website), 'ghost')].filter(Boolean).join('');
  sheet(`<h2>${t('contact')}</h2>${PAYW()}<h3>${t('firstmsg')}</h3><div class="box"><p id="cm" style="font-size:15px">${esc(copyText)}</p></div><button class="go" data-a="copy">${t('copy')}</button>${contacts ? `<h3>${esc(ag.name || '')}</h3>${contacts}<p class="s">${L ? 'Mawasiliano kutoka orodha ya NEA. Linganisha na yale uliyopewa.' : 'Contacts from the NEA list. Compare them with the ones you were given.'}</p>` : ''}`);
}
function calcSheet(j) {
  sheet(`<h2>${t('calc')}</h2><div class="grid2"><label class="f">${t('pay')}<input class="field" id="k1" type="number" inputmode="decimal" value="${esc(j.pay)}"></label><label class="f">${L ? 'KSh kwa 1 ' : 'KSh for 1 '}${esc(j.currency)}<input class="field" id="kr" type="number" inputmode="decimal" step="any" value="${RATE[j.currency] || 1}"></label><label class="f">${L ? 'Kodi kwa mwezi' : 'Rent a month'}<input class="field" id="k2" type="number" inputmode="decimal" value="${j.housing ? 0 : Math.round(j.pay * 0.3)}"></label><label class="f">${L ? 'Chakula na usafiri' : 'Food and transport'}<input class="field" id="k3" type="number" inputmode="decimal" value="${Math.round(j.pay * 0.15)}"></label></div><div class="box" id="ko" aria-live="polite"></div><p class="s">${L ? 'Makadirio tu. Weka kiwango cha leo cha ubadilishaji. Kodi na makato hayajajumuishwa.' : 'An estimate only. Enter today’s exchange rate. Tax and deductions are not included.'}</p>`);
  const run = () => { const n = id => Math.max(0, +$(id).value || 0); const left = (n('k1') - n('k2') - n('k3')) * n('kr'); $('ko').innerHTML = `<span class="s">${L ? 'Unaweza kubaki na takriban' : 'You could keep about'}</span><div class="big-n">KSh ${Math.round(left).toLocaleString('en-KE')}</div><span class="s">${L ? 'kwa mwezi' : 'a month'}</span>`; };
  ['k1', 'kr', 'k2', 'k3'].forEach(id => $(id).oninput = run); run();
}
function agencySheet(a) {
  const [k, c] = agStatus(a), jobs = D.jobs.jobs.filter(j => j.type === 'overseas' && (j.agency === a.id || j.agency === a.licence));
  sheet(`<h2>${esc(a.name)}</h2><span><span class="tag ${c}">${t(k)}</span></span><dl class="kv">${a.licence ? `<dt>${L ? 'Nambari ya leseni' : 'Licence no.'}</dt><dd>${esc(a.licence)}</dd>` : ''}${a.expires ? `<dt>${L ? 'Inaisha' : 'Expires'}</dt><dd>${fmt(parse(a.expires))}</dd>` : ''}${a.office ? `<dt>${L ? 'Ofisi' : 'Office'}</dt><dd>${esc(a.office)}</dd>` : ''}${a.countries ? `<dt>${L ? 'Nchi' : 'Countries'}</dt><dd>${esc(a.countries)}</dd>` : ''}${a.email ? `<dt>Email</dt><dd><a data-pw href="mailto:${esc(a.email)}">${esc(a.email)}</a></dd>` : ''}${a.phone ? `<dt>${L ? 'Simu' : 'Phone'}</dt><dd><a data-pw href="tel:${esc(a.phone)}">${esc(a.phone)}</a></dd>` : ''}</dl>` +
    PAYW() + `<h3>${L ? 'Tovuti na mitandao ya kijamii' : 'Website and social media'}</h3>` + agencyLinks(a) +
    `<p class="s">${L ? 'Viungo hivi vimetoka kwenye tovuti ya wakala yenyewe. Kurasa bandia hutumia majina yanayofanana: linganisha na tovuti rasmi.' : 'These links come from the agency\u2019s own website. Fake pages copy agency names, so compare with the official site.'}</p>` +
    linkBtn('https://www.neaims.go.ke', t('confirmNea'), 'ghost').replace('data-pw ', '') + `<h3>${t('agjobs')}</h3>` +
    (k !== 'valid' ? `<div class="box warn" style="font-size:14px">${t('hidden')}</div>` : (sortJobs(jobs).map(j => { const st = status(j); return `<button class="card" data-a="job" data-v="${esc(j.id)}"><span class="b"><span class="row" style="gap:6px;justify-content:space-between;flex-wrap:nowrap"><span class="row" style="gap:6px"><h3>${esc(j.title)}</h3>${isNew(j) ? `<span class="tag new">${t('New')}</span>` : ''}</span><span class="tag ${st.cls}">${esc(st.label)}</span></span><span class="s">${esc(j.country)}</span>${j.pay ? `<span class="pay">${esc(money(j.pay, j.currency))}</span>` : ''}<span class="s">${j.posted ? t('advert') + ' ' + fmt(parse(j.posted)) + ' · ' : ''}${esc(st.due)}</span></span>${CHEV}</button>`; }).join('') || `<p class="s">—</p>`)) +
    `<p class="s">${t('agnote')}</p>`);
}
const TERMS = [
  ['Job Zako only shows job adverts collected from public sources or posted by advertisers. We are not an employer, recruitment agency or government body.', 'Job Zako huonyesha tu matangazo ya kazi yaliyokusanywa kutoka vyanzo vya umma au yaliyowekwa na watangazaji. Sisi si mwajiri, wakala wa ajira wala shirika la serikali.'],
  ['We are not responsible for confirming that any job, employer or agency is real. An advert may be wrong, out of date or fake.', 'Hatuwajibiki kuthibitisha kuwa kazi, mwajiri au wakala yeyote ni wa kweli. Tangazo linaweza kuwa na makosa, limepitwa na wakati au bandia.'],
  ['Before you apply, do your own checks: confirm the agency on neaims.go.ke and confirm the job with the employer or its official website. For jobs abroad, you can also call or visit the embassy.', 'Kabla ya kuomba, fanya ukaguzi wako mwenyewe: thibitisha wakala kwenye neaims.go.ke na uthibitishe kazi na mwajiri au tovuti yake rasmi. Kwa kazi za ng’ambo, unaweza pia kupiga simu au kutembelea ubalozi.'],
  ['We advise you not to pay any money to anyone until you have done these checks. Job Zako never asks jobseekers for money.', 'Tunakushauri usimlipe mtu yeyote pesa hadi umefanya ukaguzi huu. Job Zako haiombi pesa kutoka kwa wanaotafuta kazi.'],
  ['Any agreement is between you and the advertiser. To the extent the law allows, Job Zako is not liable for any loss or harm that comes from dealing with an advertiser.', 'Makubaliano yoyote ni kati yako na mtangazaji. Kwa kiwango kinachoruhusiwa na sheria, Job Zako haiwajibiki kwa hasara au madhara yoyote yanayotokana na shughuli na mtangazaji.'],
  ['If an advert looks suspicious, report it in the app.', 'Tangazo likionekana la kutiliwa shaka, liripoti kwenye programu.']
];
const GUIDE = [
  ['Search for the agency and the job on neaims.go.ke.', 'Tafuta wakala na kazi kwenye neaims.go.ke.'],
  ['Find the phone number on the company’s own website, not only in the advert.', 'Pata nambari ya simu kwenye tovuti ya kampuni yenyewe, si kwenye tangazo pekee.'],
  ['Ask who the employer is, the salary, hours and contract length, and who pays for the visa, ticket and medical.', 'Uliza mwajiri ni nani, mshahara, saa na muda wa mkataba, na nani analipia viza, tiketi na vipimo vya afya.'],
  ['Read the full written contract before you agree or resign from your job.', 'Soma mkataba kamili ulioandikwa kabla ya kukubali au kuacha kazi yako.'],
  ['Never pay to “reserve” a job, and never send money to a personal M-Pesa number.', 'Usilipe “kuhifadhi” kazi, na usitume pesa kwa nambari ya M-Pesa ya mtu binafsi.'],
  ['Do not send your ID or passport copy until you have checked the employer. Never share PINs or SMS codes.', 'Usitume nakala ya kitambulisho au pasipoti kabla ya kumkagua mwajiri. Usishiriki PIN au misimbo ya SMS.'],
  ['For jobs abroad, call or visit the embassy to confirm the employer and visa.', 'Kwa kazi za ng’ambo, piga simu au tembelea ubalozi kuthibitisha mwajiri na viza.'],
  ['Stop and report if they rush you, refuse a call or offer a tourist visa for work.', 'Acha na uripoti wakikuharakisha, wakikataa simu au wakikupa viza ya utalii kufanya kazi.']
];

/* ---------- Scam check rules ---------- */
const SIGNS = [
  [/\b(pay|send|deposit|fee|fees|lipa|tuma|ada)\b[^.]{0,60}(ksh|sh|kes|\d{3,}|m-?pesa|pesa)|(ksh|kes|sh)\.?\s?[\d,]{3,}[^.]{0,40}(fee|deposit|processing|registration|ada)/i, ['It asks you for money', 'Inakuomba pesa']],
  [/tourist visa|visit(or)? visa|viza ya utalii/i, ['Work on a tourist or visit visa', 'Kazi kwa viza ya utalii']],
  [/urgent|hurry|today only|last chance|limited (slots|space)|only \d+ (slots|left)|haraka|leo tu|nafasi chache/i, ['It rushes you', 'Inakuharakisha']],
  [/no (interview|experience|papers|documents)|without (an )?interview|bila (mahojiano|uzoefu)/i, ['No interview or experience needed', 'Haihitaji mahojiano wala uzoefu']],
  [/passport copy|id copy|copy of (your )?(id|passport)|\botp\b|\bpin\b|sms code|nakala ya (kitambulisho|pasipoti)/i, ['It asks for ID copies or codes', 'Inaomba nakala za kitambulisho au misimbo']],
  [/guarantee|100%|hakika|hakikisho/i, ['It guarantees a job', 'Inakuhakikishia kazi']],
  [/bit\.ly|tinyurl|t\.me\/|wa\.me\/|chat\.whatsapp/i, ['Hidden or private chat link', 'Kiungo kilichofichwa au cha gumzo binafsi']],
  [/\b07\d{8}\b|\b01\d{8}\b|\+2547\d{8}/, ['A personal phone number to pay or call', 'Nambari ya simu ya mtu binafsi']]
];

/* ---------- Sending to Job Zako for checking ---------- */
function sendToJZ(subject, text) {
  const wa = String(C.WHATSAPP || '').replace(/\D/g, '');
  if (wa) window.open(`https://wa.me/${wa}?text=${encodeURIComponent(subject + '\n\n' + text)}`, '_blank');
  else window.location.href = `mailto:${C.SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}
const PHONE_ID = /(\+?\d[\d\s-]{7,}\d)|\S+@\S+\.\S+/;
const PROFS = ['Driver', 'Heavy truck driver', 'Nurse', 'Caregiver', 'House help', 'Cook or chef', 'Waiter', 'Hotel room attendant', 'Cleaner', 'Security guard', 'Mason', 'Carpenter', 'Plumber', 'Electrician', 'Welder', 'Mechanic', 'Painter', 'Tailor', 'Hairdresser', 'Farm worker', 'Teacher', 'Accountant', 'Salesperson', 'Shop attendant', 'Warehouse worker', 'Forklift operator', 'Machine operator', 'Computer and IT', 'Other'];
const COUNTIES = 'Baringo,Bomet,Bungoma,Busia,Elgeyo-Marakwet,Embu,Garissa,Homa Bay,Isiolo,Kajiado,Kakamega,Kericho,Kiambu,Kilifi,Kirinyaga,Kisii,Kisumu,Kitui,Kwale,Laikipia,Lamu,Machakos,Makueni,Mandera,Marsabit,Meru,Migori,Mombasa,Murang’a,Nairobi,Nakuru,Nandi,Narok,Nyamira,Nyandarua,Nyeri,Samburu,Siaya,Taita-Taveta,Tana River,Tharaka-Nithi,Trans Nzoia,Turkana,Uasin Gishu,Vihiga,Wajir,West Pokot'.split(',');
const opt = xs => xs.map(x => `<option>${esc(x)}</option>`).join('');
const fld = (id, label, extra = '') => `<label class="f">${label}<input class="field" id="${id}" ${extra}></label>`;
const chip = (name, x) => `<label class="pill" style="display:inline-flex;align-items:center;gap:6px;font-size:14px"><input type="checkbox" name="${name}" value="${esc(x)}" style="width:18px;height:18px;accent-color:var(--blue)">${esc(x)}</label>`;
function formErr(msg) { const e = $('ferr'); e.textContent = msg; e.hidden = false; e.scrollIntoView({ block: 'center' }); }
const val = id => ($(id)?.value || '').trim();
const ticks = name => [...document.querySelectorAll(`#sh input[name="${name}"]:checked`)].map(x => x.value);

/* ---------- Actions ---------- */
const A = {
  lang(v) { L = v === undefined ? 1 - L : +v; store.set('lang', L); welcomeText(); if (!$('app').hidden) draw(); },
  splash() { $('splash').hidden = true; },
  start() { store.set('agreed', 1); $('welcome').hidden = true; $('app').hidden = false; draw(); },
  tab(v) { tab = v; filter = ''; q = ''; draw(); $('main').scrollTop = 0; },
  f(v) { filter = v; body(); },
  x() { stack.length = 0; $('sheet').close(); },
  job(v) { const j = findJob(v); if (j) jobSheet(j); },
  agency(v) { const a = D.agencies.agencies.find(x => x.id === v); if (a) agencySheet(a); },
  contact(v) { contactSheet(findJob(v)); },
  calc(v) { calcSheet(findJob(v)); },
  copy() { navigator.clipboard?.writeText(copyText).then(() => toast(t('copied')), () => { getSelection().selectAllChildren($('cm')); toast(L ? 'Bonyeza kwa muda kunakili' : 'Press and hold to copy'); }); },
  save(v, el) { const i = saved.indexOf(v); i < 0 ? saved.push(v) : saved.splice(i, 1); store.set('saved', saved); el.textContent = i < 0 ? t('savedB') : t('save'); body(); },
  share(v) {
    const j = findJob(v), text = `${j.title} – ${j.org || j.country}. ${j.url || ''}\n(Job Zako)`;
    if (navigator.share) navigator.share({ title: j.title, text }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  },
  report(v) {
    const j = findJob(v);
    window.location.href = `mailto:${C.SUPPORT_EMAIL}?subject=${encodeURIComponent('Report job: ' + j.title)}&body=${encodeURIComponent(`Job ID: ${j.id}\n${j.title} – ${j.org || ''}\n${j.url || ''}\n\nWhat is wrong:\n`)}`;
    toast(t('reported'));
  },
  scan() {
    const x = $('msg').value.trim(); if (!x) return $('msg').focus();
    const s = SIGNS.filter(r => r[0].test(x)).map(r => r[1][L]);
    $('res').innerHTML = s.length ? `<div class="box warn"><h3 style="color:var(--red)">${s.length} ${t('found')}</h3><ul style="margin:0;padding-left:20px;display:grid;gap:6px">${s.map(z => `<li>${esc(z)}</li>`).join('')}</ul><p class="s">${t('none').split('.').slice(1).join('.').trim()}</p></div>` : `<div class="box okb">${t('none')}</div>`;
  },
  ex() { $('msg').value = L ? 'HARAKA! Kazi za keshia Dubai bila mahojiano. Tuma KSh 35,000 ada ya usajili kwa M-Pesa leo tu. Utasafiri kwa viza ya utalii.' : 'URGENT! Cashier jobs in Dubai, no interview. Send KSh 35,000 processing fee by M-Pesa today. You will travel on a tourist visa.'; A.scan(); },
  scamtab() { A.tab('chk'); },
  worker(v) {
    const w = (D.workers.workers || []).find(x => x.id === v); if (!w) return;
    const rows = [[L ? 'Uzoefu' : 'Experience', `${w.years} ${L ? 'miaka' : 'years'}`], [L ? 'Alivyojifunza' : 'How they learned', (w.learned || []).join(', ')], [L ? 'Vyeti' : 'Certificates', w.certs || (L ? 'Hakuna' : 'None')], [L ? 'Ujuzi' : 'Skills', w.skills], [L ? 'Lugha' : 'Languages', w.languages], [t('county'), w.county], [L ? 'Anataka kazi' : 'Wants work in', w.wants], [L ? 'Pasipoti' : 'Passport', w.passport], [L ? 'Anapatikana' : 'Available', w.available]].filter(x => x[1]);
    sheet(`<h2>${esc(w.name)}, ${esc(w.profession)}</h2><p class="s">${L ? 'Maelezo yametolewa na anayetafuta kazi' : 'Details given by the jobseeker'}</p>${w.about ? `<p>${esc(w.about)}</p>` : ''}<dl class="kv">${rows.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl><button class="go big" data-a="reqcontact" data-v="${esc(w.id)}">${L ? 'Omba kuwasiliana' : 'Request contact'}</button><p class="s">${L ? 'Job Zako itamuuliza mfanyakazi kwanza. Akikubali, tutakutumia nambari yake.' : 'Job Zako asks the worker first. If they accept, we send you their number.'}</p>`);
  },
  reqcontact(v) {
    sheet(`<h2>${L ? 'Omba kuwasiliana' : 'Request contact'}</h2><p class="s">${L ? 'Kwa waajiri na mawakala.' : 'For employers and agencies.'} ID: ${esc(v)}</p>` +
      fld('r1', L ? 'Jina lako' : 'Your name', 'autocomplete="name"') + fld('r2', L ? 'Kampuni au wakala' : 'Company or agency') + fld('r3', L ? 'Nambari ya leseni ya NEA (kwa kazi za ng’ambo)' : 'NEA licence no. (for jobs abroad)') + fld('r4', L ? 'Simu au barua pepe' : 'Phone or email', 'inputmode="email"') +
      `<label class="f">${L ? 'Kazi gani?' : 'Which job is it for?'}<textarea id="r5" rows="3"></textarea></label><p id="ferr" class="bad" hidden></p><button class="go big" data-a="sendreq" data-v="${esc(v)}">${L ? 'Tuma ombi' : 'Send request'}</button>`);
  },
  sendreq(v) {
    if (!val('r1') || !val('r2') || !val('r4') || !val('r5')) return formErr(L ? 'Jaza jina, kampuni, mawasiliano na kazi.' : 'Fill in your name, company, contact and the job.');
    sendToJZ('Job Zako: contact request for worker ' + v, `Worker ID: ${v}\nName: ${val('r1')}\nCompany or agency: ${val('r2')}\nNEA licence: ${val('r3') || '-'}\nContact: ${val('r4')}\nJob: ${val('r5')}`);
    stack.length = 0; $('sheet').close(); toast(L ? 'Ombi liko tayari kutumwa' : 'Your request is ready to send');
  },
  postprofile() {
    sheet(`<h2>${L ? 'Tangaza ujuzi wako' : 'Advertise your skills'}</h2><p class="s">${L ? 'Bure. Huhitaji cheti: uzoefu unatosha.' : 'Free. No certificate needed: experience counts.'}</p>` +
      fld('p1', L ? 'Jina la kwanza' : 'First name', 'autocomplete="given-name" maxlength="30"') +
      `<label class="f">${L ? 'Taaluma' : 'Profession'}<select class="field" id="p2">${opt(PROFS)}</select></label>` + fld('p2o', L ? 'Kama ni nyingine, andika hapa' : 'If other, write it here', 'maxlength="40"') +
      `<div class="grid2">${fld('p3', L ? 'Miaka ya uzoefu' : 'Years of experience', 'type="number" min="0" max="50" inputmode="numeric"')}<label class="f">${t('county')}<select class="field" id="p4">${opt(COUNTIES)}</select></label></div>` +
      `<div class="f" style="display:grid;gap:8px;font-size:13px;font-weight:700">${L ? 'Ulijifunzaje kazi yako?' : 'How did you learn your work?'}<div class="row">${['On the job', 'Apprenticeship', 'Family business', 'Self-taught', 'Training course'].map(x => chip('learned', x)).join('')}</div></div>` +
      fld('p5', L ? 'Vyeti (si lazima)' : 'Certificates (optional)', 'placeholder="KCSE, trade test, driving licence…"') +
      fld('p6', L ? 'Ujuzi mkuu' : 'Top skills', 'maxlength="100"') + fld('p7', L ? 'Lugha' : 'Languages', 'value="English, Swahili"') +
      `<div class="grid2"><label class="f">${L ? 'Unataka kazi wapi?' : 'Where do you want to work?'}<select class="field" id="p8">${opt(['Kenya', 'Abroad', 'Kenya or abroad'])}</select></label><label class="f">${L ? 'Pasipoti halali' : 'Valid passport'}<select class="field" id="p9">${opt(['No', 'Yes'])}</select></label></div>` +
      `<label class="f">${L ? 'Kuhusu mimi (bila nambari za simu)' : 'About me (no phone numbers)'}<textarea id="p10" rows="3" maxlength="300"></textarea></label>` +
      fld('p11', L ? 'Nambari yako ya simu (kwa Job Zako pekee, haionyeshwi)' : 'Your phone number (for Job Zako only, never shown)', 'type="tel" inputmode="tel"') +
      `<label class="check"><input type="checkbox" id="p12"><span>${L ? 'Nina miaka 18 au zaidi. Nakubali wasifu huu (bila nambari yangu) uonyeshwe kwenye Job Zako.' : 'I am 18 or over. I agree to this profile (without my number) being shown on Job Zako.'}</span></label><p id="ferr" class="bad" hidden></p><button class="go big" data-a="sendprofile">${L ? 'Tuma kwa ukaguzi' : 'Send for checking'}</button><p class="s">${L ? 'Job Zako hukagua kila wasifu kabla ya kuuweka.' : 'Job Zako checks every profile before it goes live.'}</p>`);
  },
  sendprofile() {
    const prof = val('p2') === 'Other' ? val('p2o') : val('p2');
    if (!val('p1') || !prof || val('p3') === '' || !val('p11')) return formErr(L ? 'Jaza jina, taaluma, miaka ya uzoefu na nambari yako ya simu.' : 'Fill in your name, profession, years of experience and your phone number.');
    if (PHONE_ID.test([val('p1'), val('p5'), val('p6'), val('p10')].join(' '))) return formErr(L ? 'Ondoa nambari za simu au barua pepe kwenye maelezo.' : 'Remove phone numbers or emails from your details.');
    if (!$('p12').checked) return formErr(L ? 'Weka alama kwenye kisanduku cha idhini.' : 'Tick the consent box.');
    sendToJZ('Job Zako: new worker profile', `First name: ${val('p1')}\nProfession: ${prof}\nYears: ${val('p3')}\nCounty: ${val('p4')}\nLearned: ${ticks('learned').join(', ') || '-'}\nCertificates: ${val('p5') || 'None'}\nSkills: ${val('p6')}\nLanguages: ${val('p7')}\nWants work in: ${val('p8')}\nPassport: ${val('p9')}\nAbout: ${val('p10')}\nPhone (private): ${val('p11')}\nConsent: yes, 18+`);
    stack.length = 0; $('sheet').close(); toast(L ? 'Asante! Tuma ujumbe ili ukaguliwe.' : 'Thank you! Send the message so we can check it.');
  },
  postjob() {
    sheet(`<h2>${L ? 'Tangaza kazi' : 'Post a job'}</h2><p class="s">${L ? 'Kwa waajiri wa Kenya na wa kimataifa. Kila tangazo hukaguliwa kabla ya kuwekwa.' : 'For Kenyan and international employers. Every advert is checked before it goes live.'}</p>` +
      `<label class="f">${L ? 'Wewe ni nani?' : 'Who are you?'}<select class="field" id="j1">${opt(['Kenyan company', 'NGO or charity', 'International organisation', 'Foreign employer', 'NEA-licensed agency', 'Government body'])}</select></label>` +
      fld('j2', L ? 'Jina la mwajiri' : 'Employer name') + `<div class="grid2">${fld('j3', L ? 'Nchi' : 'Country', 'value="Kenya"')}${fld('j4', L ? 'Mji au kaunti' : 'Town or county')}</div>` +
      fld('j5', L ? 'Kichwa cha kazi' : 'Job title') + `<div class="grid2">${fld('j6', L ? 'Mshahara kwa mwezi' : 'Pay a month', 'placeholder="KSh 30,000 / AED 2,500"')}${fld('j7', L ? 'Tarehe ya mwisho' : 'Closing date', 'type="date"')}</div>` +
      `<label class="f">${L ? 'Maelezo ya kazi na mahitaji' : 'Job details and requirements'}<textarea id="j8" rows="4"></textarea></label>` +
      fld('j9', L ? 'Gharama kwa mfanyakazi (kama zipo)' : 'Costs to the worker (if any)', 'placeholder="None"') +
      fld('j10', L ? 'Jinsi ya kuomba (kiungo au barua pepe)' : 'How to apply (link or email)') + fld('j11', L ? 'Barua pepe ya kazini' : 'Work email', 'type="email" inputmode="email"') + fld('j12', L ? 'Simu' : 'Phone', 'type="tel" inputmode="tel"') + fld('j13', L ? 'Tovuti ya kampuni' : 'Company website') + fld('j14', L ? 'Nambari ya usajili wa kampuni au leseni ya NEA' : 'Company registration or NEA licence no.') +
      `<div class="box warn" style="font-size:13px">${L ? 'Kuajiri Wakenya kufanya kazi nje: kupitia wakala mwenye leseni ya NEA, au kwa idhini ya NEA. Hatuweki matangazo yanayowatoza wafanyakazi ada ya kupata kazi.' : 'Hiring Kenyans to work abroad: through an NEA-licensed agency, or with NEA approval. We do not post adverts that charge workers a fee to get the job.'}</div>` +
      `<label class="check"><input type="checkbox" id="j15"><span>${L ? 'Nathibitisha maelezo haya ni ya kweli na nina ruhusa kuyatangaza.' : 'I confirm these details are true and I am allowed to advertise this job.'}</span></label><p id="ferr" class="bad" hidden></p><button class="go big" data-a="sendjob">${L ? 'Tuma kwa ukaguzi' : 'Send for checking'}</button>`);
  },
  sendjob() {
    if (!val('j2') || !val('j5') || !val('j8') || !val('j10') || !(val('j11') || val('j12'))) return formErr(L ? 'Jaza mwajiri, kazi, maelezo, jinsi ya kuomba na mawasiliano.' : 'Fill in the employer, job title, details, how to apply and a contact.');
    if (!$('j15').checked) return formErr(L ? 'Weka alama kwenye kisanduku cha kuthibitisha.' : 'Tick the box to confirm.');
    sendToJZ('Job Zako: new job advert', `Type: ${val('j1')}\nEmployer: ${val('j2')}\nCountry: ${val('j3')}\nLocation: ${val('j4')}\nJob: ${val('j5')}\nPay: ${val('j6')}\nCloses: ${val('j7')}\nDetails: ${val('j8')}\nCosts to worker: ${val('j9') || 'None'}\nHow to apply: ${val('j10')}\nEmail: ${val('j11')}\nPhone: ${val('j12')}\nWebsite: ${val('j13')}\nRegistration/licence: ${val('j14')}`);
    stack.length = 0; $('sheet').close(); toast(L ? 'Asante! Tuma ujumbe ili tukague tangazo lako.' : 'Thank you! Send the message so we can check your advert.');
  },
  terms() { sheet(`<h2>${L ? 'Tafadhali soma kabla ya kuomba' : 'Please read before you apply'}</h2>${TERMS.map(p => `<p>${p[L]}</p>`).join('')}`); },
  guide() { sheet(`<h2>${t('guide')}</h2><ol style="margin:0;padding-left:22px;display:grid;gap:10px">${GUIDE.map(g => `<li>${g[L]}</li>`).join('')}</ol>`); },
  contactus() { sheet(`<h2>${t('contactUs')}</h2><dl class="kv"><dt>Email</dt><dd>${esc(C.SUPPORT_EMAIL)}</dd><dt>${L ? 'Simu' : 'Phone'}</dt><dd>${esc(C.SUPPORT_PHONE)}</dd></dl><a class="go big" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="mailto:${esc(C.SUPPORT_EMAIL)}">${L ? 'Tuma barua pepe' : 'Send an email'}</a>`); },
  support() { sheet(`<h2>♥ ${t('support')}</h2><p class="mute">${L ? 'Job Zako ni bure na inaendeshwa na timu ndogo ya Kenya. Mchango mdogo husaidia kusasisha kazi kila siku.' : 'Job Zako is free and run by a small Kenyan team. A small gift helps keep jobs updated every day.'}</p><div class="box okb">${L ? 'Hii ni hiari. Haiathiri kazi, wasifu au ombi lolote. Job Zako haiombi pesa ili upate kazi.' : 'This is optional. It does not affect any job, profile or request. Job Zako never asks for money to get a job.'}</div><div class="box"><dl class="kv"><dt>M-Pesa ${L ? 'Lipa Till' : 'Buy Goods Till'}</dt><dd style="font-size:20px">${esc(C.MPESA_TILL)}</dd><dt>${L ? 'Jina' : 'Name'}</dt><dd>${esc(C.MPESA_NAME)}</dd></dl><p class="s">${L ? 'Hakikisha jina hili kabla ya kuthibitisha.' : 'Check this name appears before you confirm.'}</p></div>`); }
};
const okLinks = new Set();
function payGate(a) {
  const href = a.getAttribute('href');
  sheet(`<h2>${L ? 'Subiri kidogo' : 'Hold on'}</h2>` + PAYW() + `<p class="s">${L ? 'Unaondoka Job Zako kwenda kwa mtangazaji. Chochote utakachokubaliana nao ni kati yako na wao.' : 'You are leaving Job Zako to contact the advertiser. Anything you agree with them is between you and them.'}</p><button class="go big" data-a="payok" data-v="${esc(href)}">${L ? 'Nimeelewa, endelea' : 'I understand, continue'}</button><button class="ghost" data-a="back">${L ? 'Rudi' : 'Go back'}</button>`);
}
A.payok = href => { okLinks.add(href); back(); if (/^(tel|mailto):/.test(href)) location.href = href; else window.open(href, '_blank'); };
A.back = () => back();
document.addEventListener('click', e => {
  const pw = e.target.closest('a[data-pw]');
  if (pw && !okLinks.has(pw.getAttribute('href'))) { e.preventDefault(); payGate(pw); return; }
  const el = e.target.closest('[data-a]');
  if (el) { if (el.tagName === 'A') e.preventDefault(); A[el.dataset.a]?.(el.dataset.v, el); }
  else if (e.target === $('sheet')) { stack.length = 0; $('sheet').close(); }
});
$('sheet').addEventListener('close', () => document.body.append($('toast')));
$('agree').onchange = e => $('start').disabled = !e.target.checked;
function welcomeText() {
  document.querySelectorAll('[data-t]').forEach(e => e.dataset.t === 's_h' ? e.innerHTML = t('s_h') : e.textContent = t(e.dataset.t));
  document.querySelectorAll('#welcome [data-a=lang]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === L)));
}

/* ---------- Start ---------- */
(async () => {
  welcomeText();
  if (store.get('agreed', 0)) { $('app').hidden = false; } else { $('welcome').hidden = false; }
  const [jobs, agencies, alerts, workers] = await Promise.all([load('jobs'), load('agencies'), load('alerts'), load('workers')]);
  if (jobs) D.jobs = jobs; if (agencies) D.agencies = agencies; if (alerts) D.alerts = alerts; if (workers) D.workers = workers;
  if (!$('app').hidden) draw();
})();
})();
