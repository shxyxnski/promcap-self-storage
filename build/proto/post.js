// ---------------------------------------------------------------- Prototype layer: roller-door overview, one-row header, page transitions
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.classList.add('proto');

  // ---- header: Overview first, one sliding marker
  const covB = tabsEl.querySelector('[data-id=cov]'); covB.textContent = 'Overview'; tabsEl.insertBefore(covB, tabsEl.querySelector('button'));
  tabsEl.querySelector('[data-id=map]').textContent = 'Map'; tabsEl.querySelector('[data-id=peers]').textContent = 'Peers';
  tabsEl.querySelector('[data-id=macro]').textContent = 'Macro'; tabsEl.querySelector('[data-id=live]').textContent = 'News';
  const mark = document.createElement('span'); mark.className = 'mark'; mark.setAttribute('aria-hidden', 'true'); tabsEl.appendChild(mark);
  const moveMark = () => { const b = tabsEl.querySelector('button[aria-selected=true]'); if (b) mark.style.transform = 'translateX(' + b.offsetLeft + 'px) scaleX(' + b.offsetWidth / 100 + ')'; };
  addEventListener('resize', () => { moveMark(); if (state.tab === 'cov') KEYS.forEach((k) => setDoor(k, MEAS[meas].v(CO[k]), true)); }); if (document.fonts) document.fonts.ready.then(moveMark);
  const lg = document.querySelector('.er .pvlegend'), ft = document.querySelector('.site-footer'); if (lg && ft) ft.insertBefore(lg, ft.children[1]);
  const logo = document.querySelector('.site-header .logo'); logo.style.cursor = 'pointer'; logo.addEventListener('click', () => showTab('cov'));

  // ---- the three units
  const DOOR = { SHUR: ['#8c1109', '#fff'], SAFE: ['#0e2f3f', '#fff'], BYG: ['#f5c400', '#161616'] };
  const MEAS = {
    nta: { b: 'Discount to asset value', h: 'How far the share price sits below EPRA net tangible assets per share.', v: (c) => 1 - c.pnta, cap: (k, c) => pxFmt(k, c.px) + ' against NTA of ' + (c.cur === 'EUR' ? '€' + fmt(c.nta, 2) : fmt(c.nta, 0) + 'p') + ' (' + mmmyy(c.nta_date) + ')' },
    occ: { b: 'Space let', h: 'Occupied share of lettable space, on each company’s own definition.', v: (c) => c.occ, cap: (k, c) => c.occ_lbl },
    ltv: { b: 'Debt against property', h: 'Net debt as a share of property value (loan-to-value).', v: (c) => c.ltv, cap: (k, c) => 'Net debt is ' + x1(c.ndebitda) + ' EBITDA' }
  };
  let meas = 'nta'; const shown = { SHUR: 1, SAFE: 1, BYG: 1 };          // what each shutter covers right now; all start closed
  const lineIn = (k) => { const e = lastOf(k)[0], v = SER[k].filter((x) => x[0] >= shiftD(e, 365)).map((x) => x[1]), lo = Math.min(...v), hi = Math.max(...v), n = v.length - 1;
    const p = v.map((y, i) => (i / n * 100).toFixed(2) + ',' + (96 - (y - lo) / (hi - lo || 1) * 34).toFixed(2)).join(' ');
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,100 ' + p + ' 100,100" fill="' + SM[k].color + '" opacity=".13"/><polyline points="' + p + '" fill="none" stroke="' + SM[k].color + '" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>'; };
  const raf = {};
  function setDoor(k, to, instant) {
    const el = document.querySelector('.unit[data-k=' + k + ']'); if (!el) return;
    const sh = el.querySelector('.shutter'), num = el.querySelector('.sten'), from = shown[k], W = el.clientWidth, H = el.clientHeight;
    const put = (v) => { shown[k] = v; sh.style.transform = 'translateY(' + (-(1 - v) * 100).toFixed(3) + '%)'; num.textContent = Math.round(v * 100) + '%'; num.style.fontSize = Math.max(16, Math.min(W * .5, (v * H - 14) * .72)).toFixed(1) + 'px'; };
    cancelAnimationFrame(raf[k]);
    if (instant || calm.matches || Math.abs(from - to) < .0005) return put(to);
    const t0 = performance.now(), D = 950, ease = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const step = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / D)); put(from + (to - from) * ease(p)); if (p < 1) raf[k] = requestAnimationFrame(step); };
    put(from); raf[k] = requestAnimationFrame(step);
  }
  function roll() {
    const M = MEAS[meas];
    KEYS.forEach((k) => { setDoor(k, M.v(CO[k])); const c = document.querySelector('.bay[data-k=' + k + '] .bcap'); if (c) c.textContent = M.cap(k, CO[k]); const a = document.querySelector('.bay[data-k=' + k + ']'); if (a) a.setAttribute('aria-label', CO[k].name + '. ' + M.b + ' ' + pct(M.v(CO[k])) + '. Open the profile.'); });
    document.querySelectorAll('.meas button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === meas)));
    const h = document.querySelector('.mhelp'); if (h) h.textContent = M.h;
  }
  const covBase = viewCov;
  viewCov = function (d) {
    covBase(d);
    ['.subnav', '.kick', 'h2', '.rule', '.lede', '.covgrid'].forEach((s) => { const e = d.querySelector(':scope > ' + s); if (e) e.remove(); });
    d.querySelectorAll('.src').forEach((s) => { if (/^Bubble size = market cap/.test(s.textContent)) s.textContent = 'Bubble size shows market cap in euro.'; });
    const nextUp = (k) => DATA.upcoming.find((u) => u[1] === k && u[0] >= DATA.today);
    const rows = [
      ['Share price', (k, c) => '<b class="px">' + pxFmt(k, c.px) + '</b> ' + arrow(dayChg(k)[0]), 'top'],
      ['Year to date', (k) => arrow(retOver(k, 'YTD'))], ['One year', (k) => arrow(retOver(k, '1Y'))],
      ['Price / EPRA NTA' + pv('D'), (k, c) => x1(c.pnta, 2)], ['Dividend yield' + pv('D'), (k, c) => pct(c.yld)],
      ['Like-for-like revenue' + pv('R'), (k, c) => sgn(c.lfl) + '<small>' + esc(c.lfl_lbl) + '</small>'], ['Occupancy' + pv('R'), (k, c) => pct(c.occ) + '<small>' + esc(c.occ_lbl) + '</small>'],
      ['Loan-to-value' + pv('R'), (k, c) => pct(c.ltv)], ['Stores' + pv('R'), (k, c) => fmt(c.stores)],
      ['Mean analyst target', (k, c) => pxFmt(k, CONS[k].tMean) + ' ' + arrow(CONS[k].tMean / c.px - 1, 0)],
      ['Analyst ratings', (k) => ratingBar(CONS[k].rec).split('<div class="note"')[0]],
      ['Next date', (k) => { const u = nextUp(k); return u ? '<b>' + dmy(u[0]) + '</b><small>' + esc(u[2]) + '</small>' : '—'; }],
      ['The company', (k) => '<p>' + esc(DATA.desc[k]) + '</p>', 'txt']];
    const st = KEYS.reduce((a, k) => a + CO[k].stores, 0), cap = KEYS.reduce((a, k) => a + CO[k].mcap_eur, 0);
    const h = document.createElement('section'); h.className = 'yard'; h.setAttribute('aria-label', 'Covered companies');
    h.innerHTML = '<div class="intro2"><h2>European self storage</h2><p>Shurgard, Safestore and Big Yellow: ' + fmt(st) + ' stores and ' + eurM(cap) + ' of market value.</p>' +
        '<div class="meas" role="group" aria-label="What the shutters show"><span class="mlab">The shutter covers</span>' + Object.entries(MEAS).map(([id, m]) => '<button data-m="' + id + '" aria-pressed="false">' + m.b + '</button>').join('') + '</div><p class="mhelp" aria-live="polite"></p></div>' +
      KEYS.map((k) => '<a class="bay" data-k="' + k + '" href="#tab-' + k + '"><span class="unit" data-k="' + k + '" style="--door:' + DOOR[k][0] + ';--paint:' + DOOR[k][1] + '">' + lineIn(k) + '<span class="shutter"><span class="sten"></span></span></span><span class="bname">' + esc(CO[k].short) + '</span><span class="bcap"></span></a>').join('') +
      '<div class="ledger">' + rows.map((r) => '<div class="lr ' + (r[2] || '') + '"><div class="ll">' + r[0] + '</div>' + KEYS.map((k) => '<div class="lv">' + r[1](k, CO[k]) + '</div>').join('') + '</div>').join('') + '</div>' +
      '<p class="lnote">' + esc(LIVE.status) + '. The line inside each unit is the share price over one year.</p>';
    d.prepend(h);
    h.querySelectorAll('.bay').forEach((a) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); showTab(a.dataset.k); }));
    h.querySelectorAll('.meas button').forEach((b) => b.addEventListener('click', () => { meas = b.dataset.m; roll(); }));
    KEYS.forEach((k) => setDoor(k, shown[k], true)); roll();
  };

  // ---- company profile: the shutter becomes the page header
  const profBase = viewProfile;
  viewProfile = function (d, k) { profBase(d, k); const p = d.querySelector('.phead'); if (p) { p.dataset.k = k; const b = p.querySelector('.pl'); b.style.setProperty('--door', DOOR[k][0]); b.style.setProperty('--paint', DOOR[k][1]);
    const about = document.createElement('div'); about.className = 'about'; ['.kick', '.pdesc'].forEach((q) => { const e = b.querySelector(q); if (e) about.appendChild(e); }); b.after(about); } };

  // ---- wipe a price chart in only when the reader changes its period
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.pp'); if (!b) return; const w = b.closest('[id$=_w]'); if (w) window.__reveal.add(w.id.slice(0, -2)); }, true);

  // ---- page changes cross-fade; a unit's shutter grows into its profile header
  const showBase = showTab; let first = true;
  showTab = function (id, after) {
    const run = () => { showBase(id, after); document.body.dataset.tab = id; moveMark(); };
    if (first || !document.startViewTransition || calm.matches || document.hidden || id === state.tab) { first = false; return run(); }
    const t = document.startViewTransition(run); [t.ready, t.finished, t.updateCallbackDone].forEach((p) => p.catch(() => {}));
  };
  const h0 = (window.__H0 || '').replace('#tab-', '');
  showTab(ROUTES.includes(h0) ? h0 : 'cov');
})();
