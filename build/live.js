// ---------------------------------------------------------------- live prices: delayed Yahoo Finance quotes written every 15 minutes by a GitHub Action
const LIVE_URL = 'https://raw.githubusercontent.com/shxyxnski/promcap-self-storage/live-data/live.json';
var INTRA = INTRA || {};   // key -> [[epoch seconds, price], ...] for today's session (also declared at the top of eu.js)
var LIVE_J = null, LIVE_AT = null;
const _avUpdate = liveUpdate;
async function liveYahoo() {
  // two copies of the same file: GitHub's raw address (fastest) and this site's own (works where a company network blocks GitHub). Newest wins.
  const get = async (u) => { try { const r = await fetch(u + '?t=' + Math.floor(Date.now() / 120000), { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined }); const x = r.ok ? await r.json() : null; return x && x.d && x.asof ? x : null; } catch (e) { return null; } };
  const j = (await Promise.all([LIVE_URL].concat(/^http/.test(location.protocol) ? [location.origin + '/live.json'] : []).map(get))).filter(Boolean).sort((a, b) => Date.parse(b.asof) - Date.parse(a.asof))[0];
  if (!j || !j.d || Date.now() - Date.parse(j.asof) > 4 * 864e5) return false;
  LIVE_J = j;
  Object.keys(SM).concat(['FX']).forEach((k) => {
    const sym = k === 'FX' ? 'GBPEUR=X' : SM[k].y, rows = j.d[sym]; if (!rows || !SER[k]) return;
    const last = SER[k].length ? SER[k][SER[k].length - 1][0] : '';
    rows.forEach((r) => { if (r[0] > last) SER[k].push(r); else if (r[0] === last) SER[k][SER[k].length - 1] = r; });
    if (j.i[sym] && j.i[sym].length) INTRA[k] = j.i[sym];
  });
  KEYS.forEach((k) => {
    const L0 = lastOf(k); CO[k].px = L0[1]; CO[k].px_date = L0[0]; derive(k);
    const s = j.s && j.s[SM[k].y]; if (!s) return; const c = CONS[k];
    const set = (f, v) => { if (v != null) c[f] = v; };
    set('tMean', s.targetMeanPrice); set('tMed', s.targetMedianPrice); set('tHi', s.targetHighPrice); set('tLo', s.targetLowPrice); set('nA', s.numberOfAnalystOpinions);
    set('recMean', s.recommendationMean); set('ma50', s.fiftyDayAverage); set('ma200', s.twoHundredDayAverage); set('beta', s.beta); set('inst', s.heldPercentInstitutions); set('ins', s.heldPercentInsiders);
    if (s.rec && s.rec.reduce((a, b) => a + b, 0)) c.rec = s.rec;
    const pen = SM[k].cur === 'GBp';   // Yahoo gives UK EPS in pounds; the page works in pence
    ['eps0', 'eps1'].forEach((e) => { if (s[e] && s[e][0] != null) c[e] = s[e].map((v, i) => v == null ? c[e][i] : i === 3 ? v : pen && v < 5 ? v * 100 : v); });
  });
  // peers table: latest price, day change and, after the close, multiples and targets
  DATA.peers.forEach((p) => { const q = j.q[p[0]], s = j.s && j.s[p[0]]; if (q && q.p) { p[5] = q.p; if (q.pc) p[6] = q.p / q.pc - 1; }
    if (s) { if (s.marketCap) p[7] = s.marketCap; if (s.dividendYield != null) p[10] = s.dividendYield > 0.3 ? s.dividendYield / 100 : s.dividendYield; if (s.forwardPE) p[12] = s.forwardPE; if (s.enterpriseToEbitda) p[14] = s.enterpriseToEbitda; if (s.targetMeanPrice) p[16] = s.targetMeanPrice; if (s.numberOfAnalystOpinions) p[17] = s.numberOfAnalystOpinions; if (s.revenueGrowth != null) p[19] = s.revenueGrowth; } });
  const t = new Date(j.asof), hh = t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
  const open = Date.now() - t < 40 * 60e3 && (INTRA.SHUR || []).length && Date.now() / 1000 - INTRA.SHUR[INTRA.SHUR.length - 1][0] < 40 * 60;
  LIVE.src = 'live';
  LIVE.status = open ? 'Live · Yahoo Finance, delayed ~15 min · ' + hh + ' CET' : 'Close ' + dmy(lastOf('SHUR')[0]) + ' · Yahoo Finance, checked ' + dmy(t.toISOString().slice(0, 10)) + ' ' + hh + ' CET';
  return true;
}
liveUpdate = async function () {
  const ok = await liveYahoo();
  if (!ok) return _avUpdate();
  if (LIVE_AT === LIVE_J.asof) return; LIVE_AT = LIVE_J.asof;
  qbar(); strip();
  if (state.tab !== 'map') { const y = window.scrollY; renderDoc(state.tab); window.scrollTo(0, y); }
};
// refresh every 5 minutes while the page is open and visible
setInterval(() => { if (document.visibilityState === 'visible') liveUpdate(); }, 5 * 60e3);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && LIVE_J && Date.now() - Date.parse(LIVE_J.asof) > 15 * 60e3) liveUpdate(); });

// today's session, the way Yahoo's 1D view shows it: price, or change against yesterday's close
function intraChart(id, keys, P, box) {
  const ks = keys.filter((k) => INTRA[k]), single = keys.length === 1 || P.mode === 'price';
  const ts = [...new Set(ks.flatMap((k) => INTRA[k].map((r) => r[0])))].sort((a, b) => a - b);
  const pc = (k) => dayChg(k)[1] || INTRA[k][0][1];   // yesterday's close from the same daily series as the rest of the page
  const at = (k, t) => { let v = null; for (const r of INTRA[k]) { if (r[0] <= t) v = r[1]; else break; } return v; };
  const hm = (t) => new Date(t * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
  const own = (k, t) => { const r = INTRA[k].find((x) => x[0] === t); return r ? r[1] : null; };
  const ds = ks.map((k) => ({ label: SM[k].name, data: ts.map((t) => { const v = own(k, t); return v == null ? null : single ? +v.toFixed(2) : +((v / pc(k) - 1) * 100).toFixed(2); }), borderColor: SM[k].color, backgroundColor: SM[k].color, borderWidth: SM[k].bench ? 1.5 : 2.4, borderDash: SM[k].bench ? [4, 3] : [], pointRadius: 0, pointHoverRadius: 4, spanGaps: true, cubicInterpolationMode: 'monotone', stepped: false, hidden: keys.length > 1 && !P.on.has(k), _k: k }));
  if (single && ks.length === 1) ds.push({ label: 'Previous close', data: ts.map(() => +pc(ks[0]).toFixed(2)), borderColor: C.grey || '#999', borderDash: [3, 3], borderWidth: 1, pointRadius: 0 });
  if (CH[id]) CH[id].destroy();
  if (HAS_CHART) CH[id] = new Chart(document.getElementById(id), { type: 'line', data: { labels: ts.map(hm), datasets: ds }, options: { animation: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false },
    tooltip: { callbacks: { title: (it) => it[0].label + ' CET', label: (c) => c.dataset.label + ': ' + (single ? fmt(c.raw, 2) : (c.raw >= 0 ? '+' : '') + c.raw.toFixed(2) + '%') } } },
    scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 7, autoSkip: true, maxRotation: 0 } }, y: { grid: { color: (c) => !single && c.tick && c.tick.value === 0 ? C.zero : C.grid }, ticks: { callback: (v) => single ? fmt(v, 2) : v + '%' } } } } });
  box.querySelectorAll('.pp').forEach((b) => b.classList.toggle('on', b.dataset.p === '1D'));
  box.querySelectorAll('.chip[data-k]').forEach((b) => { const k = b.dataset.k; b.classList.toggle('off', !P.on.has(k)); const s = b.querySelector('.r'); if (s) s.innerHTML = INTRA[k] ? arrow(INTRA[k][INTRA[k].length - 1][1] / pc(k) - 1) : '—'; });
}
