// ---------------------------------------------------------------- Prototype layer: valuation overview, one-row header, folding phone pages, page transitions
(() => {
  const PHONE = matchMedia('(max-width: 719px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.classList.add('proto');

  // ---- header: Overview first, one sliding marker
  const covB = tabsEl.querySelector('[data-id=cov]'); covB.textContent = 'Overview'; tabsEl.insertBefore(covB, tabsEl.querySelector('button'));
  tabsEl.querySelector('[data-id=map]').textContent = 'Map'; tabsEl.querySelector('[data-id=peers]').textContent = 'Peers';
  tabsEl.querySelector('[data-id=macro]').textContent = 'Macro'; tabsEl.querySelector('[data-id=live]').textContent = 'News';
  const mark = document.createElement('span'); mark.className = 'mark'; mark.setAttribute('aria-hidden', 'true'); tabsEl.appendChild(mark);
  const moveMark = () => { const b = tabsEl.querySelector('button[aria-selected=true]'); if (b) mark.style.transform = 'translateX(' + b.offsetLeft + 'px) scaleX(' + b.offsetWidth / 100 + ')'; };
  addEventListener('resize', () => { moveMark(); }); if (document.fonts) document.fonts.ready.then(moveMark);
  const lg = document.querySelector('.er .pvlegend'), ft = document.querySelector('.site-footer'); if (lg && ft) ft.insertBefore(lg, ft.children[1]);
  const logo = document.querySelector('.site-header .logo'); logo.style.cursor = 'pointer'; logo.addEventListener('click', () => showTab('cov'));

  const cn = document.querySelector('.bnav [data-id=cov] span'); if (cn) cn.textContent = 'Overview';

  // ---- light and dark
  const LIGHT = [[C, { ...C }], ...Object.values(SM).map((v) => [v, { color: v.color }]), ...Object.values(OPS).map((v) => [v, { color: v.color }]), ...Object.values(SG).map((v) => [v, { color: v.color }]), ...Object.values(LAYERS).filter((v) => v.ramp).map((v) => [v, { ramp: v.ramp }])];
  const MAPC = { SHUR: '#c4483e', SAFE: '#3a86a3', BYG: '#e0a400', ARM: '#b98a00', PRIV: '#5f7785' };
  function paint(dark) {
    window.__DARK = false; LIGHT.forEach(([o, v]) => Object.assign(o, v)); window.__DARK = dark;
    if (dark) { LIGHT.forEach(([o, v]) => Object.keys(v).forEach((k) => { if (k !== 'ramp') o[k] = window.__dk(v[k]); })); Object.keys(SG).forEach((k) => { SG[k].color = MAPC[k]; });
      ['per1k', 'space'].forEach((k) => { LAYERS[k].ramp = ['#4a3434', '#e8776c']; }); ['occ', 'rent'].forEach((k) => { LAYERS[k].ramp = ['#2b3f4a', '#8cc3da']; }); }
    if (HAS_CHART) { Chart.defaults.color = C.axis; Chart.defaults.plugins.tooltip.backgroundColor = dark ? 'rgba(43,61,72,.97)' : 'rgba(14,47,63,0.94)'; }
    window.__UPRGB = dark ? '116,188,216' : '31,106,132';
    if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
    setBase(); styleChoro(); drawStores();
  }
  const thm = document.createElement('button'); thm.className = 'thm';
  const svg = (c, d) => '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  thm.innerHTML = svg('moon', '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.500 10.500z"/>') + svg('sun', '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>');
  const nameThm = () => { const t = window.__DARK ? 'Switch to light mode' : 'Switch to dark mode'; thm.title = t; thm.setAttribute('aria-label', t); };
  { const hd = document.querySelector('.site-header'); hd.insertBefore(thm, hd.querySelector('.sbtn')); }
  thm.addEventListener('click', () => {
    const run = () => { const y = scrollY; paint(!window.__DARK); nameThm(); qbar(); strip(); if (state.tab !== 'map') { renderDoc(state.tab); scrollTo(0, y); } try { localStorage.setItem('pcTheme', window.__DARK ? 'dark' : 'light'); } catch (e) {} };
    if (document.startViewTransition && !calm.matches) { const t = document.startViewTransition(run); [t.ready, t.finished, t.updateCallbackDone].forEach((p) => p.catch(() => {})); } else run();
  });
  if (window.__DARK) { paint(true); qbar(); } nameThm();

  // ---- the map is measured only once it is on screen
  let fitted = false; let mt; new ResizeObserver(() => { clearTimeout(mt); mt = setTimeout(() => { if (state.tab === 'map') map.invalidateSize(); }, 60); }).observe(document.getElementById('mapwrap'));
  const fitOnce = (after) => { if (fitted) return; fitted = true; if (!after) setTimeout(() => { map.invalidateSize(); map.fitBounds([[35, -11], [63, 28]], { animate: false }); if (map.getZoom() < 4 && !PHONE.matches) map.setView([49.5, 6], 4, { animate: false }); }, 40); };

  // ---- overview: one valuation range chart, three ways to index it
  const BASE = {
    nta: { b: 'Asset value', line: 'EPRA NTA per share', s: 'asset value', v: (k, c) => c.nta },
    high: { b: '52-week high', line: '52-week high', s: 'its 52-week high', v: (k, c) => c.hi52 },
    tgt: { b: 'Analyst target', line: 'Mean analyst target', s: 'the mean analyst target', v: (k) => CONS[k].tMean }
  };
  let base = 'nta', allRows = false, drawn = false;
  const share = (k) => CO[k].px / BASE[base].v(k, CO[k]);
  function paintField() {
    const F = document.querySelector('.field'); if (!F) return;
    const B = BASE[base], M = KEYS.map((k) => { const c = CO[k], t = CONS[k], b = B.v(k, c); return { k, px: c.px / b, lo: Math.min(c.lo52, c.px) / b, hi: Math.max(c.hi52, c.px) / b, tl: t.tLo / b, tm: t.tMean / b, th: t.tHi / b }; });
    const all = M.flatMap((m) => [m.lo, m.hi, m.tl, m.th, 1]), lo = Math.floor((Math.min(...all) - .02) * 5) / 5, hi = Math.ceil((Math.max(...all) + .02) * 5) / 5;
    const X = (v) => (v - lo) / (hi - lo) * 100, put = (e, l, w) => { e.style.left = l.toFixed(2) + '%'; if (w != null) e.style.width = w.toFixed(2) + '%'; };
    M.forEach((m) => { const r = F.querySelector('.fr[data-k=' + m.k + ']'), q = (c) => r.querySelector(c), p = X(m.px);
      { put(q('.rng'), X(m.lo), X(m.hi) - X(m.lo)); put(q('.tgt'), X(m.tl), X(m.th) - X(m.tl)); put(q('.tm'), X(m.tm)); put(q('.dot2'), p); }
      q('.fp b').textContent = Math.round(m.px * 100) + '%'; put(q('.bl'), X(1));
      r.setAttribute('aria-label', CO[m.k].name + ', ' + pxFmt(m.k, CO[m.k].px) + ', ' + Math.round(m.px * 100) + '% of ' + B.s + '. Open the profile.'); });
    const ticks = []; for (let v = lo; v <= hi + .001; v += .2) ticks.push(v);
    F.querySelector('.ax').innerHTML = ticks.map((v) => '<span style="left:' + X(v).toFixed(2) + '%"' + (Math.abs(v - 1) < .01 ? ' class="on"' : '') + '>' + Math.round(v * 100) + '%</span>').join('');
    const bn = F.querySelector('.bname2'); bn.textContent = B.line; put(bn, X(1)); bn.classList.toggle('rt', X(1) > 80);
    const n = KEYS.map((k) => Math.round(share(k) * 100) + '%');
    document.querySelector('.fsay').textContent = 'Shurgard trades at ' + n[0] + ' of ' + B.s + ', Safestore at ' + n[1] + ' and Big Yellow at ' + n[2] + '.';
    document.querySelectorAll('.meas button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === base)));
  }
  const fieldHtml = () => '<p class="fsay" aria-live="polite"></p><div class="meas" role="group" aria-label="Measure the share price against"><span class="mlab">Share price against</span>' + Object.entries(BASE).map(([id, m]) => '<button data-m="' + id + '" aria-pressed="false">' + m.b + '</button>').join('') + '</div>' +
      '<div class="field"><div class="fr fhd" aria-hidden="true"><span></span><span class="tr"><span class="bname2"></span></span><span></span></div>' +
      KEYS.map((k) => { const c = CO[k], t = CONS[k]; return '<a class="fr" data-k="' + k + '" href="#tab-' + k + '" style="--co:' + SM[k].color + '"><span class="fn"><span class="nm">' + esc(c.short) + '</span><span class="pr">' + pxFmt(k, c.px) + ' ' + arrow(dayChg(k)[0]) + '</span></span>' +
        '<span class="tr"><i class="bl"></i><i class="rng"><u>' + pxFmt(k, c.lo52) + '</u><u>' + pxFmt(k, c.hi52) + '</u></i><i class="tgt"><u>' + pxFmt(k, t.tLo) + '</u><u>' + pxFmt(k, t.tHi) + '</u></i><i class="tm"></i><i class="dot2"></i></span><span class="fp"><b></b></span></a>'; }).join('') +
      '<div class="fr fax" aria-hidden="true"><span></span><span class="tr ax"></span><span></span></div></div>' +
      '<p class="key"><span><i class="k1"></i>Share price</span><span><i class="k2"></i>52-week range</span><span><i class="k3"></i>Analyst targets, low to high, with the mean</span></p>' +
      '<p class="src">Asset value is EPRA net tangible assets per share as last reported: ' + KEYS.map((k) => CO[k].short + ' ' + mmmyy(CO[k].nta_date)).join(', ') + '.</p>';
  const links = (h) => h.querySelectorAll('a[data-k]').forEach((a) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); showTab(a.dataset.k); }));

  // Comps: the range chart sits just before the valuation table
  const compsBase = viewComps;
  viewComps = function (d) {
    compsBase(d);
    const at = [...d.querySelectorAll(':scope > .cap')].find((c) => /Valuation/.test(c.textContent)); if (!at) return;
    const cap = document.createElement('div'); cap.className = 'cap'; cap.textContent = 'Share price in context';
    const w = document.createElement('div'); w.className = 'rwrap still'; w.innerHTML = fieldHtml(); at.before(cap, w); links(w);
    w.querySelectorAll('.meas button').forEach((b) => b.addEventListener('click', () => { base = b.dataset.m; paintField(); }));
    paintField(); requestAnimationFrame(() => w.classList.remove('still'));
  };

  // Overview: what the market did, how the business is doing, what you pay, what comes next
  const covBase = viewCov;
  viewCov = function (d) {
    covBase(d);
    ['.subnav', '.kick', 'h2', '.rule', '.lede', '.covgrid'].forEach((s) => { const e = d.querySelector(':scope > ' + s); if (e) e.remove(); });
    const nextRes = (k) => DATA.upcoming.find((u) => u[1] === k && u[0] >= DATA.today && /result|trading/i.test(u[2]));
    const tail = (s) => String(s).split(', ').slice(1).join(', ') || s;          // period only, for phones
    const N = (full, sh) => full ? '<small><span class="w">' + esc(full) + '</span><span class="s">' + esc(sh == null ? full : sh) + '</span></small>' : '';
    // [label, cell html, in the "all figures" set?, class]
    const G = [
      ['Operating performance', [
        ['Like-for-like revenue growth', (k, c) => sgn(c.lfl) + N(c.lfl_lbl, tail(c.lfl_lbl)), 0, 'lead'],
        ['Occupancy', (k, c) => pct(c.occ) + N(c.occ_lbl, tail(c.occ_lbl))],
        ['Rent growth', (k, c) => sgn(c.rentg) + N(c.rentg_lbl, tail(c.rentg_lbl))]]],
      ['Valuation', [
        ['Price / NTA', (k, c) => x1(c.pnta, 2) + N('EPRA NTA, ' + mmmyy(c.nta_date), mmmyy(c.nta_date))],
        ['Implied property yield', (k, c) => pct(c.noi_y || c.ebitda_y) + (c.noi_y ? '' : N('On group EBITDA, a lower bound', 'Lower bound'))],
        ['Price / earnings', (k, c) => x1(c.px / CONS[k].eps0[0]) + N('Consensus ' + CONS[k].fy0, CONS[k].fy0.split(' ')[0])],
        ['Dividend yield', (k, c) => pct(c.yld)]]],
      ['Coming up', [
        ['Next results', (k) => { const u = nextRes(k); return u ? dmy(u[0]) + N(u[2], u[3] === 'E' || /unconfirmed/.test(u[2]) ? 'Unconfirmed' : '') : '—'; }]]],
      ['More figures', [
        ['Loan-to-value', (k, c) => pct(c.ltv)], ['Net debt / EBITDA', (k, c) => x1(c.ndebitda)],
        ['52-week range', (k, c) => pxFmt(k, c.lo52) + ' to ' + pxFmt(k, c.hi52)], ['Analyst targets', (k) => pxFmt(k, CONS[k].tLo) + ' to ' + pxFmt(k, CONS[k].tHi) + N('Mean ' + pxFmt(k, CONS[k].tMean) + ', ' + CONS[k].nA + ' analysts')],
        ['Analyst ratings', (k) => ratingBar(CONS[k].rec).split('<div class="note"')[0]], ['Stores', (k, c) => fmt(c.stores)], ['The company', (k) => '<p>' + esc(DATA.desc[k]) + '</p>', 0, 'txt']], 1]];
    const r1 = KEYS.map((k) => retOver(k, '1Y')), lf = KEYS.map((k) => CO[k].lfl), p0 = (v) => Math.abs(v * 100).toFixed(0) + '%', p1 = (v) => Math.abs(v * 100).toFixed(1) + '%';
    const span = (v, p) => { const a = v.map(Math.abs).sort((x, y) => x - y); return v.every((x) => x > 0) ? 'up ' + p(a[0]) + ' to ' + p(a[2]) : v.every((x) => x < 0) ? 'down ' + p(a[0]) + ' to ' + p(a[2]) : 'between ' + sgn(Math.min(...v)) + ' and ' + sgn(Math.max(...v)); };
    const h = document.createElement('section'); h.className = 'yard' + (allRows ? ' all' : ''); h.setAttribute('aria-label', 'Covered companies');
    h.innerHTML = '<h2>The three stocks are ' + span(r1, p0) + ' over a year; like-for-like revenue is ' + span(lf, p1) + '</h2>' +
      '<div class="ovc" data-toc="Share prices"><div id="pcOv_w"></div><p class="src">Share prices rebased to 100 (1D: change since the previous close), local currency, dividends excluded. Dashed: iShares European Property Yield ETF. ' + esc(LIVE.status) + '.</p></div>' +
      '<div class="ledger"><div class="lr lh"><div class="ll"></div>' + KEYS.map((k) => '<a class="lv" data-k="' + k + '" href="#tab-' + k + '"><span class="nm">' + esc(CO[k].short) + '</span><span class="pr">' + pxFmt(k, CO[k].px) + ' ' + arrow(dayChg(k)[0]) + '</span></a>').join('') + '</div>' +
      G.map((g) => '<div class="lg' + (g[2] ? ' xtra' : '') + '"><h3>' + g[0] + '</h3>' + g[1].map((r) => '<div class="lr ' + (r[3] || '') + '"><div class="ll">' + r[0] + '</div>' + KEYS.map((k) => '<div class="lv">' + r[1](k, CO[k]) + '</div>').join('') + '</div>').join('') + '</div>').join('') + '</div>' +
      '<button class="morebtn" aria-expanded="' + allRows + '">' + (allRows ? 'Show fewer figures' : 'Show all figures') + '</button>';
    d.prepend(h); links(h);
    const mb = h.querySelector('.morebtn'); mb.addEventListener('click', () => { allRows = !allRows; h.classList.toggle('all', allRows); mb.setAttribute('aria-expanded', allRows); mb.textContent = allRows ? 'Show fewer figures' : 'Show all figures'; });
    if (!drawn) { drawn = true; window.__reveal.add('pcOv'); }
    priceChart('pcOv', { keys: ['SHUR', 'SAFE', 'BYG', 'IPRP'] });
  };

  // ---- company profile: description under the name
  const profBase = viewProfile;
  viewProfile = function (d, k) { profBase(d, k); const p = d.querySelector('.phead'); if (!p) return; p.dataset.k = k; const b = p.querySelector('.pl');
    const about = document.createElement('div'); about.className = 'about'; ['.kick', '.pdesc'].forEach((q) => { const e = b.querySelector(q); if (e) about.appendChild(e); }); b.after(about); };

  // ---- phones: overview first, detail on request. Every titled section folds; long rows and findings open on tap
  const opened = new Map();
  const HINT = (id, t) => { if (!KEYS.includes(id)) return ''; const c = CO[id], s = CONS[id];
    return /^Returns/.test(t) ? sgn(retOver(id, '1Y')) + ' in a year' : /^Valuation/.test(t) ? x1(c.pnta, 2) + ' NTA' : /^Consensus/.test(t) ? 'mean ' + pxFmt(id, s.tMean) : /^Store footprint/.test(t) ? fmt(c.stores) + ' stores' : /^Dividends/.test(t) ? pct(c.yld) + ' yield' : ''; };
  function tap(el, key) { el.classList.toggle('open', !!opened.get(key)); el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-expanded', String(!!opened.get(key)));
    const flip = () => { const on = !el.classList.contains('open'); opened.set(key, on); el.classList.toggle('open', on); el.setAttribute('aria-expanded', String(on)); };
    el.addEventListener('click', (e) => { if (!e.target.closest('a,button')) flip(); }); el.addEventListener('keydown', (e) => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(); } }); }
  function fold(id) {
    const d = document.getElementById('doc'); if (!PHONE.matches) return;
const SN = { IPRP: 'Property ETF', SSS: 'Stor-Age', CITY: 'Cityvarasto', SRE: 'Sirius', REN: 'Renta', STOXX: 'STOXX 600' };
    d.querySelectorAll('.chip[data-k]').forEach((c) => { const m = SN[c.dataset.k]; if (m) c.childNodes.forEach((n) => { if (n.nodeType === 3 && n.data.trim()) n.data = m + ' '; }); });
    [...d.querySelectorAll('.cap')].filter((c) => !c.closest('.phead')).forEach((c, i) => {
      const act = c.querySelector('.act'); if (act) act.remove();
      const t = c.textContent.trim().replace(/^\d+\.\s*/, ''), key = id + '|' + t, box = document.createElement('details'); box.className = 'fold';
      box.open = opened.has(key) ? opened.get(key) : i === 0 && id !== 'cov';
      const sm = document.createElement('summary'), hint = HINT(id, t); sm.innerHTML = '<span>' + esc(t) + '</span>' + (hint ? '<em>' + esc(hint) + '</em>' : '');
      const bd = document.createElement('div'); bd.className = 'fb'; let n = c.nextSibling;
      while (n && !(n.nodeType === 1 && (n.classList.contains('cap') || n.classList.contains('fold') || n.querySelector('.cap,.fold')))) { const x = n.nextSibling; bd.appendChild(n); n = x; }
      c.replaceWith(box); box.append(sm, bd); if (act) bd.appendChild(act);
      box.addEventListener('toggle', () => { opened.set(key, box.open); if (box.open && PMAP && bd.querySelector('#pmap')) { PMAP.invalidateSize(); const g = []; PMAP.eachLayer((l) => { if (l.getLatLng) g.push(l.getLatLng()); }); if (g.length) PMAP.fitBounds(L.latLngBounds(g).pad(.08)); } });
    });
    d.querySelectorAll('#tPeers tbody tr:not(.tier),#tVal tbody tr,#tFoot tbody tr,#tCons tbody tr,#tScale tbody tr').forEach((r) => tap(r, id + '#' + r.children[0].textContent.slice(0, 24) + r.closest('table').id));
    d.querySelectorAll('ol.find li').forEach((li, i) => { const r = document.createElement('span'); r.className = 'rest'; [...li.childNodes].forEach((n) => { if (n.nodeName !== 'B') r.appendChild(n); }); if (!li.querySelector('b') || !r.textContent.trim()) { li.appendChild(r); r.className = ''; return; } li.appendChild(r); tap(li, id + '!' + i); });
    d.querySelectorAll('.cards .card').forEach((c) => { const hd = c.firstElementChild; if (!hd || !c.querySelector('p')) return; const key = id + '$' + hd.textContent, box = document.createElement('details'); box.className = 'fold'; box.open = !!opened.get(key);
      const sm = document.createElement('summary'); sm.innerHTML = '<span>' + esc(hd.textContent.trim()) + '</span>'; const bd = document.createElement('div'); bd.className = 'fb'; hd.remove(); bd.append(...c.childNodes); box.append(sm, bd); box.addEventListener('toggle', () => opened.set(key, box.open)); c.replaceWith(box); });
    const le = d.querySelector(':scope > .lede'); if (le && le.textContent.length > 110) tap(le, id + '~lede');
    const ab = d.querySelector('.about'); if (ab) tap(ab, id + '~about');
  }
  // ---- page contents: a slim marker on the right edge that opens on hover, focus or tap
  const toc = document.createElement('nav'); toc.className = 'toc2'; toc.setAttribute('aria-label', 'On this page'); document.body.appendChild(toc);
  let heads = [], shut, held = false;
  const barH = () => document.querySelector('.appbar').offsetHeight;
  const topOf = (e) => e.getBoundingClientRect().top;
  function setCur(i) { toc.querySelectorAll('button').forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }
  function spy() { if (held || !heads.length) return; let i = 0; heads.forEach((h, j) => { if (topOf(h) <= barH() + 60) i = j; }); if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = heads.length - 1; setCur(i); }
  function buildToc() {
    const d = document.getElementById('doc'); heads = state.tab === 'map' ? [] : [...d.querySelectorAll('.cap,.lg h3,[data-toc]')].filter((e) => !e.closest('.phead') && e.offsetParent);
    toc.hidden = heads.length < 2;
    const name = (e) => { if (e.dataset.toc) return e.dataset.toc; const c = e.cloneNode(true); c.querySelectorAll('.act,button,.pv').forEach((x) => x.remove()); return c.textContent.trim().replace(/^\d+\.\s*/, ''); };
    toc.innerHTML = '<p>On this page</p>' + heads.map((e) => '<button><i></i><span>' + esc(name(e)) + '</span></button>').join('');
    toc.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { if (!toc.classList.contains('open')) return; held = true; setCur(i); const h = heads[i];
      scrollTo({ top: scrollY + topOf(h) - barH() - 22, behavior: calm.matches ? 'auto' : 'smooth' }); h.classList.remove('here'); void h.offsetWidth; h.classList.add('here'); }));
    spy();
  }
  const openToc = (on) => { clearTimeout(shut); toc.classList.toggle('open', on); };
  toc.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') openToc(true); });
  toc.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(shut); shut = setTimeout(() => openToc(false), 220); } });
  toc.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) openToc(true); }); toc.addEventListener('focusout', (e) => { if (!toc.contains(e.relatedTarget) && !toc.matches(':hover')) openToc(false); });
  toc.addEventListener('keydown', (e) => { if (e.key === 'Escape') { openToc(false); document.activeElement.blur(); } });
  document.addEventListener('click', (e) => { if (toc.contains(e.target)) { if (!toc.classList.contains('open')) setTimeout(() => openToc(true), 0); } else openToc(false); if (e.target.closest && e.target.closest('.morebtn')) buildToc(); });
  ['wheel', 'touchmove', 'keydown'].forEach((v) => addEventListener(v, () => { held = false; }, { passive: true }));
  let tick = 0; addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; spy(); }); }, { passive: true });

  const renderBase = renderDoc;
  renderDoc = function (id) { renderBase(id); fold(id); held = false; buildToc(); };
  PHONE.addEventListener('change', () => { if (state.tab !== 'map') renderDoc(state.tab); });

/*TOUR*/
  // ---- wipe a price chart in only when the reader changes its period
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.pp'); if (!b) return; const w = b.closest('[id$=_w]'); if (w) window.__reveal.add(w.id.slice(0, -2)); }, true);

  // ---- page changes cross-fade; the company name carries over to its profile
  const showBase = showTab; let first = true;
  showTab = function (id, after) {
    const run = () => { showBase(id, after); document.body.dataset.tab = id; moveMark(); buildToc(); if (id === 'map') fitOnce(after); };
    if (first || !document.startViewTransition || calm.matches || document.hidden || touring || id === state.tab) { first = false; return run(); }
    const t = document.startViewTransition(run); [t.ready, t.finished, t.updateCallbackDone].forEach((p) => p.catch(() => {}));
  };
  const h0 = (window.__H0 || '').replace('#tab-', '');
  showTab(ROUTES.includes(h0) ? h0 : 'cov');
  TOUR.first();
})();
