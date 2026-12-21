// ---------------------------------------------------------------- Prototype layer: valuation overview, one-row header, folding phone pages, page transitions
(() => {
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

  // ---- overview: one valuation range chart, three ways to index it
  const PHONE = matchMedia('(max-width: 719px)');
  const BASE = {
    nta: { b: 'Asset value', line: 'EPRA NTA per share', s: 'asset value', v: (k, c) => c.nta },
    high: { b: '52-week high', line: '52-week high', s: 'its 52-week high', v: (k, c) => c.hi52 },
    tgt: { b: 'Analyst target', line: 'Mean analyst target', s: 'the mean analyst target', v: (k) => CONS[k].tMean }
  };
  let base = 'nta', allRows = false, drawn = false;
  const share = (k) => CO[k].px / BASE[base].v(k, CO[k]);
  function paintField(from0) {
    const F = document.querySelector('.field'); if (!F) return;
    const B = BASE[base], M = KEYS.map((k) => { const c = CO[k], t = CONS[k], b = B.v(k, c); return { k, px: c.px / b, lo: Math.min(c.lo52, c.px) / b, hi: Math.max(c.hi52, c.px) / b, tl: t.tLo / b, tm: t.tMean / b, th: t.tHi / b }; });
    const all = M.flatMap((m) => [m.lo, m.hi, m.tl, m.th, 1]), lo = Math.floor((Math.min(...all) - .02) * 5) / 5, hi = Math.ceil((Math.max(...all) + .02) * 5) / 5;
    const X = (v) => (v - lo) / (hi - lo) * 100, put = (e, l, w) => { e.style.left = l.toFixed(2) + '%'; if (w != null) e.style.width = w.toFixed(2) + '%'; };
    M.forEach((m) => { const r = F.querySelector('.fr[data-k=' + m.k + ']'), q = (c) => r.querySelector(c), p = X(m.px);
      if (from0) { put(q('.rng'), p, 0); put(q('.tgt'), p, 0); put(q('.tm'), p); put(q('.dot2'), p); }
      else { put(q('.rng'), X(m.lo), X(m.hi) - X(m.lo)); put(q('.tgt'), X(m.tl), X(m.th) - X(m.tl)); put(q('.tm'), X(m.tm)); put(q('.dot2'), p); }
      q('.fp b').textContent = Math.round(m.px * 100) + '%'; put(q('.bl'), X(1));
      r.setAttribute('aria-label', CO[m.k].name + ', ' + pxFmt(m.k, CO[m.k].px) + ', ' + Math.round(m.px * 100) + '% of ' + B.s + '. Open the profile.'); });
    const ticks = []; for (let v = lo; v <= hi + .001; v += .2) ticks.push(v);
    F.querySelector('.ax').innerHTML = ticks.map((v) => '<span style="left:' + X(v).toFixed(2) + '%"' + (Math.abs(v - 1) < .01 ? ' class="on"' : '') + '>' + Math.round(v * 100) + '%</span>').join('');
    const bn = F.querySelector('.bname2'); bn.textContent = B.line; put(bn, X(1)); bn.classList.toggle('rt', X(1) > 80);
    const n = KEYS.map((k) => Math.round(share(k) * 100) + '%');
    document.querySelector('.yard h2').textContent = 'Shurgard trades at ' + n[0] + ' of ' + B.s + ', Safestore at ' + n[1] + ' and Big Yellow at ' + n[2];
    document.querySelectorAll('.meas button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === base)));
  }
  const covBase = viewCov;
  viewCov = function (d) {
    covBase(d);
    ['.subnav', '.kick', 'h2', '.rule', '.lede', '.covgrid'].forEach((s) => { const e = d.querySelector(':scope > ' + s); if (e) e.remove(); });
    const nextUp = (k) => DATA.upcoming.find((u) => u[1] === k && u[0] >= DATA.today);
    // [label, value, note, always shown?]
    const rows = [
      ['Dividend yield', (k, c) => pct(c.yld), null, 1], ['Like-for-like revenue', (k, c) => sgn(c.lfl), (k, c) => c.lfl_lbl, 1], ['Occupancy', (k, c) => pct(c.occ), (k, c) => c.occ_lbl, 1],
      ['Loan-to-value', (k, c) => pct(c.ltv), null, 1], ['Next date', (k) => { const u = nextUp(k); return u ? dmy(u[0]) : '—'; }, (k) => (nextUp(k) || [])[2], 1],
      ['Price / EPRA NTA', (k, c) => x1(c.pnta, 2), (k, c) => 'NTA ' + mmmyy(c.nta_date)], ['Year to date', (k) => arrow(retOver(k, 'YTD'))], ['One year', (k) => arrow(retOver(k, '1Y'))],
      ['52-week range', (k, c) => pxFmt(k, c.lo52) + ' to ' + pxFmt(k, c.hi52)], ['Analyst targets', (k) => pxFmt(k, CONS[k].tLo) + ' to ' + pxFmt(k, CONS[k].tHi), (k) => 'Mean ' + pxFmt(k, CONS[k].tMean) + ', ' + CONS[k].nA + ' analysts'],
      ['Analyst ratings', (k) => ratingBar(CONS[k].rec).split('<div class="note"')[0]], ['Net debt / EBITDA', (k, c) => x1(c.ndebitda)], ['Stores', (k, c) => fmt(c.stores)], ['The company', (k) => '<p>' + esc(DATA.desc[k]) + '</p>', null, 0, 'txt']];
    const h = document.createElement('section'); h.className = 'yard' + (allRows ? ' all' : ''); h.setAttribute('aria-label', 'Covered companies');
    h.innerHTML = '<h2 aria-live="polite"></h2>' +
      '<div class="meas" role="group" aria-label="Measure the share price against"><span class="mlab">Share price against</span>' + Object.entries(BASE).map(([id, m]) => '<button data-m="' + id + '" aria-pressed="false">' + m.b + '</button>').join('') + '</div>' +
      '<div class="field"><div class="fr fhd" aria-hidden="true"><span></span><span class="tr"><span class="bname2"></span></span><span></span></div>' +
      KEYS.map((k) => { const c = CO[k], t = CONS[k]; return '<a class="fr" data-k="' + k + '" href="#tab-' + k + '" style="--co:' + SM[k].color + '"><span class="fn"><span class="nm">' + esc(c.short) + '</span><span class="pr">' + pxFmt(k, c.px) + ' ' + arrow(dayChg(k)[0]) + '</span></span>' +
        '<span class="tr"><i class="bl"></i><i class="rng"><u>' + pxFmt(k, c.lo52) + '</u><u>' + pxFmt(k, c.hi52) + '</u></i><i class="tgt"><u>' + pxFmt(k, t.tLo) + '</u><u>' + pxFmt(k, t.tHi) + '</u></i><i class="tm"></i><i class="dot2"></i></span><span class="fp"><b></b></span></a>'; }).join('') +
      '<div class="fr fax" aria-hidden="true"><span></span><span class="tr ax"></span><span></span></div></div>' +
      '<p class="key"><span><i class="k1"></i>Share price</span><span><i class="k2"></i>52-week range</span><span><i class="k3"></i>Analyst targets, low to high, with the mean</span></p>' +
      '<div class="ledger"><div class="lr lh"><div class="ll"></div>' + KEYS.map((k) => '<div class="lv">' + esc(CO[k].short) + '</div>').join('') + '</div>' +
      rows.map((r) => '<div class="lr ' + (r[4] || '') + (r[3] ? '' : ' xtra') + '"><div class="ll">' + r[0] + '</div>' + KEYS.map((k) => { const n = r[2] && r[2](k, CO[k]); return '<div class="lv">' + r[1](k, CO[k]) + (n ? '<small>' + esc(n) + '</small>' : '') + '</div>'; }).join('') + '</div>').join('') + '</div>' +
      '<button class="morebtn" aria-expanded="' + allRows + '">' + (allRows ? 'Show fewer figures' : 'Show all figures') + '</button><p class="lnote">' + esc(LIVE.status) + '. EPRA NTA as last reported: ' + KEYS.map((k) => CO[k].short + ' ' + mmmyy(CO[k].nta_date)).join(', ') + '.</p>';
    d.prepend(h);
    h.querySelectorAll('a.fr').forEach((a) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); showTab(a.dataset.k); }));
    h.querySelectorAll('.meas button').forEach((b) => b.addEventListener('click', () => { base = b.dataset.m; paintField(); }));
    const mb = h.querySelector('.morebtn'); mb.addEventListener('click', () => { allRows = !allRows; h.classList.toggle('all', allRows); mb.setAttribute('aria-expanded', allRows); mb.textContent = allRows ? 'Show fewer figures' : 'Show all figures'; });
    if (!drawn && !calm.matches) { drawn = true; paintField(true); void h.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => paintField())); } else { h.classList.add('still'); paintField(); requestAnimationFrame(() => h.classList.remove('still')); }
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
  const renderBase = renderDoc;
  renderDoc = function (id) { renderBase(id); fold(id); };
  PHONE.addEventListener('change', () => { if (state.tab !== 'map') renderDoc(state.tab); });

  // ---- wipe a price chart in only when the reader changes its period
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.pp'); if (!b) return; const w = b.closest('[id$=_w]'); if (w) window.__reveal.add(w.id.slice(0, -2)); }, true);

  // ---- page changes cross-fade; the company name carries over to its profile
  const showBase = showTab; let first = true;
  showTab = function (id, after) {
    const run = () => { showBase(id, after); document.body.dataset.tab = id; moveMark(); };
    if (first || !document.startViewTransition || calm.matches || document.hidden || id === state.tab) { first = false; return run(); }
    const t = document.startViewTransition(run); [t.ready, t.finished, t.updateCallbackDone].forEach((p) => p.catch(() => {}));
  };
  const h0 = (window.__H0 || '').replace('#tab-', '');
  showTab(ROUTES.includes(h0) ? h0 : 'cov');
})();
