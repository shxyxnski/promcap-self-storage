  // =====================================================================  first-visit tour
  // One spotlight that glides over the real page and works it as it goes. One idea per stop; skippable at any point; replayed from the ? button.
  let touring = false;
  const TOUR = (() => {
    const $ = (s) => document.querySelector(s), vis = (e) => e && e.offsetParent !== null ? e : null;
    let root, hole, card, ghost, at = 0, run = 0, raf = 0, cur = null, tgt = null, focusBack = null;
    const seen = () => { try { return localStorage.getItem('pcTour') === 'done'; } catch (e) { return true; } };
    const setSeen = () => { try { localStorage.setItem('pcTour', 'done'); } catch (e) {} };
    const mix = (els) => { const r = els.filter(Boolean).map((e) => e.getBoundingClientRect()).filter((q) => q.width); return r.length ? { left: Math.min(...r.map((q) => q.left)), top: Math.min(...r.map((q) => q.top)), right: Math.max(...r.map((q) => q.right)), bottom: Math.max(...r.map((q) => q.bottom)) } : null; };
    const text = (k) => '<b>' + k[0] + '</b><span>' + k[1] + '</span>';

    // ---- the stops. el: what the light falls on; go: what the tour does there
    const nta = () => KEYS.map((k) => CO[k].short + ' ' + mmmyy(CO[k].nta_date)).join(', ');
    const STOPS = [
      { t: 'Start with the market', tab: 'cov', el: () => $('.ovc'), top: () => $('.ovc'),
        b: 'All three share prices against the European property ETF. Choose one day to five years, or click a name to hide its line.',
        go: async (S) => { for (const p of ['5Y', '1Y']) { await S.click('.ovc .pp[data-p="' + p + '"]'); await S.wait(1500); } } },
      { t: 'Then the business', tab: 'cov', el: () => mix([$('.lh'), $('.ledger .lg')]), top: () => $('.ledger'),
        b: 'Like-for-like revenue growth comes first, then occupancy, rent and valuation. The small print gives the period, because the three companies report at different times.',
        go: async (S) => { const r = [...document.querySelectorAll('.ledger .lg:not(.xtra) .lr')].slice(0, 3); for (const e of r) { if (!S.on()) return; e.classList.add('tglow'); await S.wait(750); e.classList.remove('tglow'); } } },
      { t: 'How fresh is each figure?', tab: 'cov', el: () => $('.ovc .src'), top: () => $('.ovc .src'), wide: true,
        b: 'Prices are delayed, by about 15 minutes at best. The highlighted line shows when they were last checked; outside trading hours you see the last close.',
        x: () => '<ul class="pace"><li class="p1"><i></i>' + text(['Through the trading day', 'Share prices, and what moves with them: price / NTA, yields, P/E']) + '</li><li class="p2"><i></i>' + text(['After the close', 'Analyst targets and estimates']) + '</li><li class="p3"><i></i>' + text(['Reviewed weekly', 'News, calendar, interest rates']) + '</li><li class="p4"><i></i>' + text(['When a company reports', 'Revenue, occupancy, debt and NTA (' + nta() + ')']) + '</li></ul>' },
      { t: 'Open a company', tab: 'cov', el: () => state.tab === 'SHUR' ? $('.phead') : $('.lh'), top: () => state.tab === 'SHUR' ? $('.subnav') : $('.lh'),
        b: 'Click a company name for its own page: price, returns, valuation against the other two, operations by country, results and call transcripts.',
        go: async (S) => { await S.wait(500); await S.click('.lh a[data-k=SHUR]', () => showTab('SHUR')); } },
      { t: 'Move around a long page', tab: 'SHUR', phone: 'Each page is a list of sections. Tap one to open it, tap again to close it.', el: () => PHONE.matches ? S_fold() : toc, top: () => PHONE.matches ? S_fold() : null,
        b: 'Every page has this marker on its right edge. Hover over it to see what the page contains, then click a heading to go there.',
        go: async (S) => { if (PHONE.matches) { const f = S_fold(); await S.wait(500); await S.click(f.querySelector('summary'), () => { f.open = true; }); return; }
          await S.move(toc); if (!S.on()) return; openToc(true); await S.wait(900); const b = [...toc.querySelectorAll('button')].find((q) => /Valuation/.test(q.textContent)); await S.click(b, () => b.click()); }, end: () => openToc(false) },
      { t: 'See the price in context', tab: 'comps', el: () => vis($('.rwrap')) || $('.rwrap'), top: () => $('.rwrap'), pre: () => { const f = $('.rwrap') && $('.rwrap').closest('details'); if (f) f.open = true; },
        b: 'Comps puts the three side by side. Here the same prices are measured against asset value, then the 52-week high, then analyst targets.',
        go: async (S) => { for (const m of ['high', 'tgt', 'nta']) { await S.click('.meas [data-m=' + m + ']'); await S.wait(1300); } }, end: () => { base = 'nta'; if ($('.field')) paintField(); } },
      { t: 'Every store, where it stands', tab: 'map', el: () => $('#mapwrap'), pre: () => scrollTo(0, 0),
        b: () => fmt(ST.length) + ' stores at their exact location, covered companies and private chains. Zoom in and click one for its address and nearby competitors. Some Big Yellow stores are still to be added; the legend keeps count.',
        go: async (S) => { await S.wait(900); if (!S.on()) return; map.flyTo([51.51, -0.12], 11, { duration: calm.matches ? 0 : 2.6 }); await S.wait(4600); if (!S.on()) return; map.flyTo([49.5, 6], 4, { duration: calm.matches ? 0 : 1.8 }); }, end: () => map.setView([49.5, 6], PHONE.matches ? 3 : 4, { animate: false }) },
      { t: 'What the other tabs hold', tab: 'map', el: () => PHONE.matches ? $('.bnav') : $('.tabs'), keep: true, up: true,
        b: '', x: () => '<ul class="holds">' + [['peers', 'Peers', 'Other listed names, and the private capital behind the platforms'], ['land', 'Landscape', 'Which company operates where, by country'], ['macro', 'Macro', 'Policy rates, bond yields and housing'], ['live', 'News', 'What moved the sector, and the results calendar']].map((q) => '<li data-h="' + q[0] + '">' + text([q[1], q[2]]) + '</li>').join('') + '</ul>' + (PHONE.matches ? '<p>Landscape, Macro and News are under More.</p>' : ''),
        go: async (S) => { for (const id of ['peers', 'land', 'macro', 'live']) { if (!S.on()) return; card.querySelectorAll('.holds li').forEach((l) => l.classList.toggle('now', l.dataset.h === id)); const e = PHONE.matches ? $('.bnav [data-id=' + id + ']') || $('.bnav [data-id=more]') : $('.tabs [data-id=' + id + ']'); await S.move(e); await S.wait(1150); } card.querySelectorAll('.holds li').forEach((l) => l.classList.remove('now')); } },
      { t: 'Check any number', tab: 'sources', el: () => $('#doc table.t'), top: () => $('#doc h2'),
        b: 'Sources lists where each dataset comes from and how old it is. Across the dashboard, a small letter tells you what kind of figure you are looking at:',
        x: () => '<ul class="tags">' + [['R', 'Reported', 'straight from a source document'], ['D', 'Derived', 'calculated from reported figures'], ['E', 'Estimated', 'approximate, check before quoting'], ['A', 'Assumed', 'an assumption, or data still to come']].map((q) => '<li><span class="pv ' + q[0] + '">' + q[0] + '</span><div>' + text([q[1], q[2]]) + '</div></li>').join('') + '</ul>' },
      { t: 'Or just search', tab: 'sources', el: () => mix([PHONE.matches ? $('.site-header') : $('.gsearch'), $('#gres.on')]), keep: true,
        b: () => 'Find any company, country or figure from here.' + (PHONE.matches ? ' To see this tour again, open More.' : ' The moon switches to dark mode, and the question mark replays this tour.'), next: 'Start exploring',
        pre: () => { if (PHONE.matches) $('.site-header').classList.add('searching'); scrollTo(0, 0); },
        go: async (S) => { const q = document.getElementById('gq'); await S.move(q); for (let i = 1; i <= 9; i++) { if (!S.on()) return; q.value = 'occupancy'.slice(0, i); await S.wait(95); } q.dispatchEvent(new Event('input')); },
        end: () => { const q = document.getElementById('gq'); q.value = ''; document.getElementById('gres').classList.remove('on'); $('.site-header').classList.remove('searching'); } }
    ];
    const S_fold = () => [...document.querySelectorAll('.fold')].find((f) => /Valuation/.test(f.textContent)) || $('.fold');

    // ---- the light follows its target every frame, so scrolling, resizing and live refreshes never leave it behind
    function area() { const phone = PHONE.matches, s = STOPS[at], bar = $('.appbar').getBoundingClientRect().bottom, ch = card.offsetHeight;
      return { l: 6, r: innerWidth - 6, t: s && s.keep ? 6 : bar + 4, b: phone && !(s && s.up) ? innerHeight - ch - 22 : innerHeight - 8 }; }
    function frame() {
      raf = requestAnimationFrame(frame); const s = STOPS[at]; if (!s || !root.classList.contains('live')) return;
      let r = s.el(); if (r instanceof Element) r = r.getBoundingClientRect(); const A = area();
      if (r && r.right > r.left) { const p = s.keep ? 6 : 12; tgt = [Math.max(A.l, r.left - p), Math.max(A.t, r.top - p), Math.min(A.r, r.right + p), Math.min(A.b, r.bottom + p)]; if (tgt[3] - tgt[1] < 24) tgt = [A.l, A.t, A.r, A.t + 24]; }
      if (!tgt) return; if (!cur || calm.matches) cur = tgt.slice(); const k = .15; cur = cur.map((v, i) => Math.abs(tgt[i] - v) < .3 ? tgt[i] : v + (tgt[i] - v) * k);
      hole.style.transform = 'translate(' + cur[0] + 'px,' + cur[1] + 'px)'; hole.style.width = Math.max(0, cur[2] - cur[0]) + 'px'; hole.style.height = Math.max(0, cur[3] - cur[1]) + 'px';
      place(s);
    }
    let cp = null;
    function place(s) {
      const w = card.offsetWidth, h = card.offsetHeight, m = 18; let x, y;
      if (PHONE.matches) { x = (innerWidth - w) / 2; y = s.up ? innerHeight - h - $('.bnav').offsetHeight - 20 : innerHeight - h - 10; }
      else { const [l, t, r, b] = tgt, mid = Math.max(m, Math.min(innerWidth - w - m, (l + r) / 2 - w / 2)), my = Math.max(76, Math.min(innerHeight - h - m, (t + b) / 2 - h / 2));
        if (l - w - m > m) { x = l - w - m; y = my; } else if (innerWidth - r - w - m > m) { x = r + m; y = my; } else if (innerHeight - b - h - m > m) { x = mid; y = b + m; } else if (t - h - m > 70) { x = mid; y = t - h - m; } else { x = innerWidth - w - 64; y = innerHeight - h - 28; } }
      if (!cp || calm.matches) cp = [x, y]; cp = [cp[0] + (x - cp[0]) * .16, cp[1] + (y - cp[1]) * .16]; card.style.transform = 'translate(' + cp[0].toFixed(1) + 'px,' + cp[1].toFixed(1) + 'px)';
    }

    // ---- hands: a pointer that moves to a control and presses it
    function hands(id) {
      const on = () => touring && id === run, wait = (ms) => new Promise((f) => setTimeout(f, ms));
      const move = async (e) => { if (typeof e === 'string') e = $(e); if (!on() || !e) return; const r = e.getBoundingClientRect(); ghost.classList.add('on'); ghost.style.transform = 'translate(' + (r.left + Math.min(r.width * .6, r.width - 6)) + 'px,' + (r.top + r.height * .6) + 'px)'; await wait(calm.matches ? 0 : 760); };
      return { on, wait, move, click: async (e, fn) => { const el = typeof e === 'string' ? $(e) : e; await move(el); if (!on() || !el) return; ghost.classList.remove('press'); void ghost.offsetWidth; ghost.classList.add('press'); await wait(calm.matches ? 0 : 170); if (!on()) return; if (fn) fn(); else (typeof e === 'string' ? $(e) : el).click(); } };
    }

    async function show(i) {
      const old = STOPS[at]; if (root.classList.contains('live') && old && old.end) old.end(); ghost.classList.remove('on');
      at = i; const s = STOPS[i], id = ++run, S = hands(id), val = (v) => typeof v === 'function' ? v() : v;
      if (state.tab !== s.tab) { showTab(s.tab); const d = document.getElementById('doc'); d.classList.remove('tin'); void d.offsetWidth; d.classList.add('tin'); }
      if (s.pre) s.pre();
      const b = PHONE.matches && s.phone ? s.phone : val(s.b);
      card.classList.toggle('wide', !!s.wide); card.innerHTML = '<div class="tb"><h2 id="tourT" tabindex="-1">' + s.t + '</h2>' + (b ? '<p>' + b + '</p>' : '') + (s.x ? s.x() : '') + '</div><div class="tprog" role="img" aria-label="Stop ' + (i + 1) + ' of ' + STOPS.length + '">' + STOPS.map((q, j) => '<i class="' + (j < i ? 'was' : j === i ? 'now' : '') + '"></i>').join('') + '</div>' +
        '<div class="tf"><button class="tskip">' + (i === STOPS.length - 1 ? 'Close' : 'Skip tour') + '</button><span></span>' + (i ? '<button class="tback">Back</button>' : '') + '<button class="tnext">' + (s.next || 'Next') + '</button></div>';
      card.querySelector('.tskip').onclick = () => stop(false); card.querySelector('.tnext').onclick = () => i === STOPS.length - 1 ? stop(true) : show(i + 1); const bk = card.querySelector('.tback'); if (bk) bk.onclick = () => show(i - 1);
      card.querySelector('.tnext').focus({ preventScroll: true });
      const settle = () => { const e = s.top && s.top(); if (e) scrollTo({ top: Math.max(0, scrollY + e.getBoundingClientRect().top - $('.appbar').offsetHeight - 26), behavior: calm.matches ? 'auto' : 'smooth' }); };
      root.classList.add('live'); requestAnimationFrame(settle); await S.wait(950); if (S.on() && s.go) { try { await s.go(S); if (S.on()) { await S.wait(500); ghost.classList.remove('on'); } } catch (e) { console.warn('tour', e); } }
      if (S.on() && s.tab === 'cov' && state.tab === 'SHUR') { await S.wait(80); settle(); }
    }

    function build() {
      root = document.createElement('div'); root.className = 'tour'; root.innerHTML = '<div class="tcover"></div><div class="thole"></div><div class="ghost" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 2.500l13.500 11.200-6 .8 3.500 6.700-2.900 1.500-3.400-6.800L5 20z" fill="#111" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/></svg><i></i></div><div class="tcard" role="dialog" aria-modal="true" aria-labelledby="tourT"></div>';
      document.body.appendChild(root); hole = root.querySelector('.thole'); card = root.querySelector('.tcard'); ghost = root.querySelector('.ghost');
      // keep the tour's own clicks away from the page's outside-click handlers
      root.addEventListener('click', (e) => e.stopPropagation());
      touring = true; cur = tgt = cp = null; focusBack = document.activeElement; raf = requestAnimationFrame(frame); addEventListener('keydown', keys, true);
    }
    function keys(e) {
      if (root) root.classList.add('kb');
      if (!touring) return; const live = root.classList.contains('live');
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); live ? stop(false) : leave(false); }
      else if (live && e.key === 'ArrowRight') { e.preventDefault(); if (at < STOPS.length - 1) show(at + 1); } else if (live && e.key === 'ArrowLeft') { e.preventDefault(); if (at) show(at - 1); }
      else if (e.key === 'Tab') { const f = [...root.querySelectorAll('button')].filter((b) => b.offsetParent || b.getClientRects().length); if (!f.length) return; const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
      else if (e.key === '/') { e.preventDefault(); e.stopPropagation(); }
    }
    function stop(home) {
      const s = STOPS[at]; run++; if (s && s.end) s.end(); setSeen(); touring = false; cancelAnimationFrame(raf); removeEventListener('keydown', keys, true);
      root.classList.add('bye'); const r = root; setTimeout(() => r.remove(), 380); if (PC.pcOv) PC.pcOv.period = '1Y'; if (home) { showTab('cov'); scrollTo(0, 0); } if (focusBack && focusBack.focus) focusBack.focus({ preventScroll: true });
    }

    // ---- opening: the real price lines draw themselves across the page, then settle into the chart they belong to
    let opening = null;
    function linePaths() { const ch = CH.pcOv; if (!ch) return []; return ch.data.datasets.map((d, i) => { const p = ch.getDatasetMeta(i).data.map((m, j) => d.data[j] == null ? null : [m.x, m.y]).filter(Boolean); return { d: 'M' + p.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), c: d.borderColor, e: p[p.length - 1], n: SM[d._k] ? SM[d._k].name : '', k: d._k, w: d.borderWidth }; }).filter((l) => l.e); }
    function open() {
      if (!CH.pcOv) { build(); show(0); return; }
      build(); const o = document.createElement('div'); o.className = 'topen'; opening = o; const L0 = linePaths(), a = CH.pcOv.chartArea, ph = PHONE.matches;
      const big = { x: innerWidth * (ph ? .06 : .05), y: innerHeight * (ph ? .54 : .47), w: innerWidth * (ph ? .88 : .8), h: innerHeight * (ph ? .36 : .44) }, sx = big.w / (a.right - a.left), sy = big.h / (a.bottom - a.top);
      o.innerHTML = '<svg class="tlines" aria-hidden="true"><g style="transform:translate(' + (big.x - a.left * sx) + 'px,' + (big.y - a.top * sy) + 'px) scale(' + sx + ',' + sy + ')">' + L0.map((l) => '<path d="' + l.d + '" fill="none" stroke="' + l.c + '" stroke-width="' + (KEYS.includes(l.k) ? 3 : 1.5) + '" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"' + (KEYS.includes(l.k) ? '' : ' opacity=".5"') + '/>').join('') + '</g></svg>' +
        '<div class="tnames" aria-hidden="true">' + L0.filter((l) => KEYS.includes(l.k)).sort((p, q) => p.e[1] - q.e[1]).map((l) => ({ l, y: big.y + (l.e[1] - a.top) * sy })).map((q, i, A) => { if (i && q.y < A[i - 1].y + 24) q.y = A[i - 1].y + 24; return '<span style="left:' + (big.x + (l_x(q.l) - a.left) * sx + 12) + 'px;top:' + q.y + 'px;color:' + q.l.c + '">' + q.l.n + '</span>'; }).join('') + '</div>' +
        '<div class="thello" role="dialog" aria-modal="true" aria-labelledby="helloT"><h2 id="helloT">European self storage, in one place</h2><p>Prices, operations, valuation and every store for Shurgard, Safestore and Big Yellow. New here? Ten short stops show you where everything is and how current it is.</p><div><button class="tnext go">Show me around</button><button class="tskip">Skip, I’ll explore myself</button></div></div>';
      root.appendChild(o); o.querySelector('.go').onclick = () => leave(true); o.querySelector('.tskip').onclick = () => leave(false); setTimeout(() => o.querySelector('.go') && o.querySelector('.go').focus({ preventScroll: true }), 60);
    }
    const l_x = (l) => l.e[0];
    function leave(tour) {
      const o = opening; if (!o) return; opening = null; if (state.tab !== 'cov') showTab('cov'); scrollTo(0, 0);
      const cv = CH.pcOv && CH.pcOv.canvas.getBoundingClientRect(), g = o.querySelector('g'), L1 = linePaths(); if (g && L1.length === g.children.length) [...g.children].forEach((p, i) => p.setAttribute('d', L1[i].d));
      o.classList.add('land'); if (cv && g) g.style.transform = 'translate(' + cv.left + 'px,' + cv.top + 'px) scale(1,1)';
      const T = calm.matches ? 0 : 1050; setTimeout(() => o.classList.add('gone'), T); setTimeout(() => { o.remove(); if (tour && touring) show(0); else if (!tour) stop(false); }, T + (calm.matches ? 0 : 320));
      if (!tour) setSeen();
    }

    // ---- ways in
    const q = document.createElement('button'); q.className = 'thm tq'; q.title = 'Take the tour'; q.setAttribute('aria-label', 'Take the tour'); q.innerHTML = svg('qm', '<circle cx="12" cy="12" r="9"/><path d="M9.300 9.300a2.800 2.800 0 1 1 3.900 2.600c-.8.4-1.200.9-1.200 1.800M12 17v.01"/>');
    thm.before(q); const start = () => { if (touring) return; if (state.tab !== 'cov') showTab('cov'); scrollTo(0, 0); setTimeout(open, 60); }; q.addEventListener('click', start);
    const sheet = $('.sheet .body'); if (sheet) { const b = document.createElement('button'); b.className = 'sh-i'; b.innerHTML = '<b>Take the tour</b><span>Ten short stops through the dashboard</span>'; b.addEventListener('click', (e) => { e.stopPropagation(); const d = b.closest('dialog'); if (d.open) d.close(); start(); }); sheet.insertBefore(b, sheet.querySelector('.sh-n')); }
    return { first: () => { if (/[?&]tour\b/.test(location.search) || (!seen() && !(window.__H0 || ''))) open(); } };
  })();
