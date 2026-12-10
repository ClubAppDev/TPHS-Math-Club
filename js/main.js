/* Torrey Pines Math Club: shared script for every page. Each block checks for its elements first. */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- officers (officers.html): replace the draft entries with real names and roles ---------- */
const officers = [
  ['Officer name', 'Role', ''],
  ['Officer name', 'Role', ''],
  ['Officer name', 'Role', ''],
  ['Officer name', 'Role', '']
];
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if ($('#people')) {
  $('#people').innerHTML = officers.map(([n, r, b]) => `<li><b>${esc(n)}</b> -- ${esc(r)}${b ? `. ${esc(b)}` : ''}</li>`).join('');
  if ($('#draftnote')) $('#draftnote').hidden = !officers.some(o => o[0] === 'Officer name');
}

/* ---------- season, read against today's date ---------- */
const events = [
  ['2026-10-01','2027-03-31','Oct to Mar','California Mathematics League'],
  ['2026-11-05','2026-11-05','Nov 5, 2026','AMC 10 A and AMC 12 A'],
  ['2026-11-13','2026-11-13','Nov 13, 2026','AMC 10 B and AMC 12 B'],
  ['2027-02-05','2027-02-06','Feb 5 and 6, 2027','AIME'],
  ['2027-03-20','2027-03-21','Spring 2027','USAJMO and USAMO'],
  ['2027-03-25','2027-03-25','Spring 2027','10th Falcon Math Contest'],
  ['2027-04-17','2027-04-17','April 2027','UCSD Honors Math Contest']
];
const today = new Date(); today.setHours(0, 0, 0, 0);
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const pad = n => String(n).padStart(2, '0'); /* deslop-keep: two-digit seconds on the AMC timer */

/* ---------- homepage mockups ---------- */
const mon = new Date(today); mon.setDate(today.getDate() - ((today.getDay() + 6) % 7));
const days = ['Mon','Tue','Wed','Thu','Fri'].map((n, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return [n, d]; });
$$('[data-cal-head]').forEach(h => h.innerHTML = '<span></span>' + days.map(([n, d]) => `<span class="${+d === +today ? 'today' : ''}">${n}<b class="tnum">${d.getDate()}</b></span>`).join(''));
$$('[data-cal-cols]').forEach(c => c.innerHTML = days.map(([n]) => `<div>${n === 'Wed' ? '<span class="ev-blk"><b>Math Club</b>Room 43</span>' : ''}</div>`).join(''));

const rows = events.map(([s, e, when, t, time]) => { const st = D(s), en = D(e); return {t, when, st, en, time, past: en < today, live: st <= today && en >= today}; });
const nx = rows.find(r => !r.past && !r.live);
$$('[data-track]').forEach(u => u.innerHTML = rows.map(r => `<li class="${r.past ? 'past' : r.live ? 'live' : r === nx ? 'next' : ''}"><b>${r.t}</b><span class="tnum">${r.when}</span><em>${r.past ? 'Done' : r.live ? 'In season' : r === nx ? 'Next up' : ''}</em></li>`).join(''));
if (nx) {
  const n = Math.round((nx.st - today) / 864e5);
  $$('[data-next-name]').forEach(e => e.textContent = nx.t);
  $$('[data-next-days]').forEach(e => e.textContent = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days`);
  $$('[data-next-when]').forEach(e => e.textContent = nx.when);
}



/* ---------- exam countdown panel (homepage): picks the next exam from `events` by itself, every second ---------- */
const xc = $('[data-xc]');
if (xc) {
  const short = {'California Mathematics League': 'CML', 'AMC 10 A and AMC 12 A': 'AMC', 'AMC 10 B and AMC 12 B': 'AMC', 'AIME': 'AIME', 'USAJMO and USAMO': 'USAMO', '10th Falcon Math Contest': 'FMC', 'UCSD Honors Math Contest': 'UCSD'};
  const abbr = t => short[t] || t.split(/\s+/).filter(w => /^[A-Z0-9]/.test(w)).map(w => /^[A-Z0-9]+$/.test(w) ? w : w[0]).join('').slice(0, 6);
  const exact = w => /[A-Za-z]+ \d{1,2}\b/.test(w); /* "Feb 5, 2027" is a real date; "Spring 2027" is a placeholder */
  const startOf = r => { const [hh, mm] = (r.time || '00:00').split(':').map(Number); const d = new Date(r.st); d.setHours(hh, mm, 0, 0); return d; };
  const endOf = r => { const d = new Date(r.en); d.setHours(23, 59, 59, 999); return d; };
  const exams = rows.filter(r => r.en - r.st < 7 * 864e5); /* one-off exams, not season-long leagues */
  const addM = (d, k) => { const r = new Date(d), day = r.getDate(); r.setDate(1); r.setMonth(r.getMonth() + k); r.setDate(Math.min(day, new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); return r; };
  const units = [['mo', 'Months'], ['d', 'Days'], ['h', 'Hours'], ['m', 'Minutes'], ['s', 'Seconds']];
  const el = k => xc.querySelector(`[data-xc-${k}]`), cd = el('cd');
  const fullDate = d => d.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'});
  /* 3D word: one span per letter, set on a gentle arch like a varsity banner */
  const word = w => { const n = w.length; el('big').dataset.word = w; dispatchEvent(new CustomEvent('xc-word', {detail: w})); el('big').innerHTML = [...w].map((c, i) => { const o = i - (n - 1) / 2; return `<span class="ch" data-c="${esc(c)}" style="--y:${(o * o * 0.06).toFixed(3)}em;--r:${(o * 3.2).toFixed(1)}deg">${esc(c)}</span>`; }).join(''); };
  let shown = null, mode = '';
  const tiles = () => { cd.innerHTML = units.map(([k, l], i) => `${i ? '<i class="xc-sep">:</i>' : ''}<span class="xc-u" data-u="${k}"><span class="xc-n"><b>0</b><b>0</b></span><small>${l}</small></span>`).join(''); };
  const show = (r, m, now) => {
    if (r === shown && m === mode) return;
    shown = r; mode = m; xc.dataset.mode = m;
    if (!r) {
      word('GG'); el('state').textContent = 'Season complete'; el('state').parentNode.hidden = false;
      el('name').textContent = 'That is a wrap for this season'; el('name').hidden = false; el('when').textContent = 'New contest dates are posted each spring.';
      el('then').textContent = ''; el('sr').textContent = ''; cd.innerHTML = ''; return;
    }
    const next = exams[exams.indexOf(r) + 1];
    word(abbr(r.t));
    el('name').textContent = r.t; el('name').hidden = abbr(r.t) === r.t;
    el('then').textContent = next ? `After that: ${next.t}, ${next.when}` : 'Last exam of the season';
    if (m === 'live') {
      el('state').textContent = 'Happening now'; el('state').parentNode.hidden = false; el('when').textContent = `${r.when}. Good luck, everyone!`; cd.innerHTML = ''; el('sr').textContent = '';
    } else {
      el('state').textContent = exact(r.when) ? '' : 'Estimated: date not announced yet'; el('state').parentNode.hidden = exact(r.when);
      el('when').textContent = exact(r.when) ? `${fullDate(startOf(r))}${r.time ? ` at ${startOf(r).toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'})}` : ''}` : r.when;
      el('sr').textContent = `${r.t} starts ${exact(r.when) ? fullDate(startOf(r)) : r.when}.`;
      tiles();
    }
  };
  const tick = () => {
    const now = new Date();
    const live = exams.find(r => startOf(r) <= now && now <= endOf(r));
    if (live) return show(live, 'live', now);
    const up = exams.find(r => startOf(r) > now);
    show(up || null, up ? 'count' : 'done', now);
    if (!up) return;
    const target = startOf(up);
    let mo = 0; while (addM(now, mo + 1) <= target) mo++;
    let sec = Math.floor((target - addM(now, mo)) / 1000);
    const v = {mo, d: Math.floor(sec / 86400), h: Math.floor(sec % 86400 / 3600), m: Math.floor(sec % 3600 / 60), s: sec % 60};
    units.forEach(([k]) => {
      const box = cd.querySelector(`[data-u="${k}"] .xc-n`), str = pad(v[k]);
      if (box.children.length !== str.length) box.innerHTML = [...str].map(c => `<b>${c}</b>`).join('');
      [...str].forEach((c, i) => { const b = box.children[i]; if (b.textContent !== c) { b.textContent = c; if (!reduce) { b.classList.remove('roll'); void b.offsetWidth; b.classList.add('roll'); } } });
    });
  };
  tick();
  setInterval(() => { if (!document.hidden) tick(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}

const typers = $$('[data-type]');
let ti = 0, hold = 0;
const type = () => {
  typers.forEach(t => t.textContent = t.dataset.type.slice(0, ti));
  const full = typers[0] ? typers[0].dataset.type : '';
  if (ti < full.length) ti++;
  else if (hold < 22) { hold++; if (hold === 8) $$('.mfoot').forEach(m => { m.classList.remove('go-send'); void m.offsetWidth; m.classList.add('go-send'); }); }
  else { ti = 0; hold = 0; }
};
if (typers.length) {
  if (reduce) typers.forEach(t => t.textContent = t.dataset.type);
  else setInterval(() => { if (!document.hidden) type(); }, 70);
}

/* ---------- copy email ---------- */
$$('.copy').forEach(b => b.addEventListener('click', async () => {
  const s = b.parentNode.querySelector('.copied'), t = b.querySelector('span');
  try {
    await navigator.clipboard.writeText('tphsmathclub@gmail.com');
    t.textContent = 'Copied'; b.classList.add('done');
    if (s) s.textContent = 'Email copied.';
    setTimeout(() => { t.textContent = 'Copy email'; b.classList.remove('done'); }, 2000);
  } catch (_) {
    t.textContent = 'Select the address to copy';
    if (s) s.textContent = 'Copying is blocked here. Select the address instead.';
    setTimeout(() => { t.textContent = 'Copy email'; }, 3000);
  }
}));

/* ---------- mobile menu ---------- */
const menu = $('#menu'), drawer = $('#drawer');
if (menu && drawer) {
  menu.addEventListener('click', () => { const o = drawer.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });
  drawer.addEventListener('click', e => { if (e.target.closest('a')) { drawer.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); } });
}

/* ---------- background video ---------- */
const load = v => { if (!v.src && v.dataset.src) v.src = v.dataset.src; };
const play = v => { load(v); const p = v.play(); if (p) p.catch(() => {}); };
const heroVids = $$('#herobg video'), lazies = $$('video.lazy');
/* each hero loop shows for 5 seconds, starting past the loop's own crossfade so its seam never shows */
const START = 1.15, SHOW = 5000;
let cur = 0, timer = null, heroSeen = false;
heroVids.forEach(v => { load(v); v.preload = 'auto'; v.addEventListener('loadedmetadata', () => { if (v.currentTime < START) v.currentTime = START; }, {once: true}); });
const ready = (v, cb) => { let done = false; const go = () => { if (!done) { done = true; cb(); } }; v.addEventListener('playing', go, {once: true}); setTimeout(go, 700); };
const heroTick = () => {
  const n = (cur + 1) % heroVids.length, old = heroVids[cur], nv = heroVids[n];
  try { nv.currentTime = START; } catch (_) {}
  play(nv);
  ready(nv, () => {
    old.classList.remove('on'); old.classList.add('prev'); nv.classList.add('on');
    setTimeout(() => { old.classList.remove('prev'); old.pause(); try { old.currentTime = START; } catch (_) {} }, 1450);
  });
  cur = n;
};
const startHero = () => {
  clearInterval(timer);
  if (reduce || !heroSeen) return;
  const v = heroVids[cur];
  if (v.currentTime > START + SHOW / 1000) { try { v.currentTime = START; } catch (_) {} }
  play(v); timer = setInterval(heroTick, SHOW);
};
const stopHero = () => { clearInterval(timer); heroVids.forEach(v => v.pause()); };
if ('IntersectionObserver' in window && (heroVids.length || lazies.length)) {
  const io = new IntersectionObserver(es => es.forEach(en => {
    const v = en.target;
    if (v === heroVids[0]) { heroSeen = en.isIntersecting; heroSeen ? startHero() : stopHero(); return; }
    if (en.isIntersecting && !reduce) play(v); else v.pause();
  }), {rootMargin: '120px'});
  if (heroVids.length) io.observe(heroVids[0]);
  lazies.forEach(v => io.observe(v));
}

/* ---------- header shadow once you scroll ---------- */
const hdr = $('.hdr');
if (hdr) {
  let tk = false;
  addEventListener('scroll', () => { if (tk) return; tk = true; requestAnimationFrame(() => { hdr.classList.toggle('scrolled', scrollY > 8); tk = false; }); }, {passive: true});
}

/* ---------- spotlight: when a link jumps to a section (e.g. about.html#join), flash it so the eye lands there ---------- */
const spot = () => {
  const id = decodeURIComponent(location.hash.slice(1));
  const el = id && document.getElementById(id);
  if (!el) return;
  el.classList.remove('spot'); void el.offsetWidth;
  setTimeout(() => el.classList.add('spot'), reduce ? 0 : 350);
};
addEventListener('hashchange', spot);
if (document.readyState === 'complete') spot(); else addEventListener('load', spot);
document.addEventListener('animationend', e => { if (e.animationName.startsWith('spot')) e.target.classList.remove('spot'); });
})();
