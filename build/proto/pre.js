// Prototype: chart behaviour shared by every chart (runs before the dashboard script)
window.__UPRGB = '31,106,132';
window.__DARK = document.documentElement.dataset.theme === 'dark';
// colours that chart code spells out itself, and what they become on a dark page
window.__DK = { '#7a0c06': '#e0675d', '#9e160d': '#d9534a', '#c41f14': '#ef5a4e', '#e3837b': '#f2b5af', '#0e2f3f': '#8cc3da', '#2e7b96': '#4a9ab6', '#9cc3d3': '#c5dfe9', '#234b97': '#8fb4f0', '#1f6a84': '#74bcd8', '#1f8a4c': '#74bcd8', '#d8dde1': '#26353e', '#595959': '#a0b1bb', '#1f2a33': '#8a9ca7', '#9aa5ac': '#7f929e', '#d9a400': '#edbd2a', '#868e96': '#97a6b0', '#3e8e9e': '#4a9ab6', '#ced4da': '#52646f', '#a61e4d': '#e0719a', '#7048e8': '#a58bf2', '#0b7285': '#45a9bc', '#7f97a6': '#93a9b6', '#fff': '#101a20' };
window.__dk = (c) => { if (!window.__DARK) return c; if (Array.isArray(c)) return c.map(window.__dk); if (typeof c !== 'string') return c; const k = c.slice(0, 7).toLowerCase(); if (c[0] === '#') return window.__DK[c.toLowerCase()] || (window.__DK[k] ? window.__DK[k] + c.slice(7) : c); return c.replace('rgba(122,12,6', 'rgba(224,103,93').replace('rgba(46,123,150', 'rgba(116,188,216'); };
(() => {
  if (typeof Chart === 'undefined') return;
  const Base = Chart, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const isPrice = (cfg) => cfg.type === 'line' && cfg.data.datasets.some((d) => d._k);
  window.__reveal = new Set();                       // chart ids whose next draw should wipe in (set when the reader changes the period)
  // phones: about 50 points a line instead of 100-260, thinner strokes, full width, an axis that hugs the lines
  // equal distance on the axis = equal time. Old prices are weekly and recent ones daily, and thin stocks skip five-minute bars, so points are placed on an even time grid
  function even(cfg) {
    const D = cfg.data, La = D.labels, phone = innerWidth < 720; if (La.length < 8) return;
    const day = /^\d{4}-\d\d-\d\d$/.test(La[0]), T = La.map((l) => day ? Date.parse(l) / 864e5 : +l.slice(0, 2) * 60 + +l.slice(3, 5)), t0 = T[0], t1 = T[T.length - 1], span = t1 - t0;
    const step = phone ? Math.max(span / 50, day ? 1 : 5) : day ? (span > 400 ? 7 : 0) : 5; if (!step || (phone && La.length < 40 && day)) return;
    const N = Math.round(span / step), ends = Array.from({ length: N + 1 }, (_, i) => i === N ? t1 : t0 + i * step), idx = ends.map(() => []); let b = 0;
    T.forEach((t, i) => { while (b < N && t > ends[b] + 1e-6) b++; idx[b].push(i); });
    const name = (t) => day ? new Date(Math.round(t) * 864e5).toISOString().slice(0, 10) : String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.round(t % 60)).padStart(2, '0');
    D.datasets.forEach((d) => { const src = d.data; d.data = idx.map((g) => { for (let j = g.length - 1; j >= 0; j--) if (src[g[j]] != null) return src[g[j]]; return null; }); d.spanGaps = true; });
    D.labels = idx.map((g, i) => g.length ? La[g[g.length - 1]] : name(ends[i]));
  }
  function slim(cfg) {
    const D = cfg.data, y = cfg.options.scales && cfg.options.scales.y, x = cfg.options.scales && cfg.options.scales.x, multi = D.datasets.filter((d) => d._k).length > 1;
    D.datasets.forEach((d) => { if (d._k) d.borderWidth = d.borderDash && d.borderDash.length ? 1.2 : 1.8; d.cubicInterpolationMode = 'monotone'; });
    if (y && y.min == null && multi) { const v = D.datasets.filter((d) => !d.hidden).flatMap((d) => d.data).filter((q) => q != null); if (v.length) { const lo = Math.min(...v), hi = Math.max(...v), p = (hi - lo) * .06 || 1; y.min = lo - p; y.max = hi + p; y.ticks.includeBounds = false; } }
    if (y) y.ticks.maxTicksLimit = 6; if (x) x.ticks.maxTicksLimit = 5;
    cfg.options.layout = { padding: { right: multi ? 6 : 46, top: 6 } }; cfg.$bare = multi;
  }
  class PC2 extends Base {
    constructor(el, cfg) {
      const id = el && el.id, o = cfg.options = cfg.options || {}; if (window.__DARK) cfg.data.datasets.forEach((d) => { d.borderColor = window.__dk(d.borderColor); d.backgroundColor = window.__dk(d.backgroundColor); });
      if (isPrice(cfg)) { cfg.$price = 1; cfg.data.datasets.forEach((d) => { if (d.borderColor === '#1f8a4c') d.borderColor = window.__dk('#1f6a84'); }); if (o.scales && o.scales.y) { o.scales.y.border = { display: false }; o.scales.y.ticks = Object.assign({ maxTicksLimit: 7, padding: 8 }, o.scales.y.ticks); } o.layout = { padding: { right: 82, top: 6 } }; even(cfg); if (innerWidth < 720) slim(cfg); }
      super(el, cfg);
      if (window.__reveal.delete(id) && !calm.matches) {
        const t0 = performance.now(), step = (t) => { if (!this.ctx) return; const p = Math.min(1, (t - t0) / 650); this.$wipe = 1 - Math.pow(1 - p, 3); this.draw(); if (p < 1) requestAnimationFrame(step); else { this.$wipe = null; this.draw(); } };
        this.$wipe = 0; requestAnimationFrame(step);
      }
    }
  }
  window.Chart = PC2;
  const SHORT = { IPRP: 'Property ETF', STOXX: 'STOXX 600', FTMC: 'FTSE 250', SSS: 'Stor-Age', CITY: 'Cityvarasto', SRE: 'Sirius', REN: 'Renta', MONT: 'Montea', WDP: 'WDP', SGRO: 'SEGRO', SHUR: 'Shurgard', SAFE: 'Safestore', BYG: 'Big Yellow' };
  Base.register({
    id: 'proto',
    beforeDatasetsDraw(ch) { if (ch.$wipe == null) return; const a = ch.chartArea, x = ch.ctx; x.save(); x.beginPath(); x.rect(a.left, 0, (a.right - a.left) * ch.$wipe + 2, ch.height); x.clip(); ch.$clip = 1; },
    afterDatasetsDraw(ch) {
      if (ch.$clip) { ch.ctx.restore(); ch.$clip = 0; }
      const x = ch.ctx, a = ch.chartArea;
      if (ch.config.type === 'line' && ch.tooltip && ch.tooltip.opacity && ch.tooltip.caretX) { x.save(); x.strokeStyle = window.__DARK ? 'rgba(211,220,225,.4)' : 'rgba(14,47,63,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(Math.round(ch.tooltip.caretX) + .5, a.top); x.lineTo(Math.round(ch.tooltip.caretX) + .5, a.bottom); x.stroke(); x.restore(); }
      if (!ch.config._config.$price || ch.$wipe != null) return;
      // name each line at its right-hand end, so the reader does not have to match colours to a legend
      const L = []; let n = 0;
      ch.data.datasets.forEach((d, i) => { if (!ch.isDatasetVisible(i)) return; if (d._k) n++; const m = ch.getDatasetMeta(i).data; for (let j = d.data.length - 1; j >= 0; j--) if (d.data[j] != null && m[j]) { L.push({ y: m[j].y, x: m[j].x, d, v: d.data[j] }); break; } });
      L.sort((p, q) => p.y - q.y); L.forEach((l, i) => { l.ty = i && l.y < L[i - 1].ty + 14 ? L[i - 1].ty + 14 : l.y; });
      x.save(); x.textBaseline = 'middle'; x.textAlign = 'left';
      L.forEach((l) => { const ref = !l.d._k; x.fillStyle = l.d.borderColor; if (!ref) { x.beginPath(); x.arc(l.x, l.y, 3, 0, 7); x.fill(); } if (ch.config._config.$bare) return;
        x.font = (ref || SHORT[l.d._k] === undefined || l.d.borderDash && l.d.borderDash.length ? '400' : '600') + ' 11px Geist, Helvetica, Arial, sans-serif'; if (l.d._k === 'BYG') x.fillStyle = window.__DARK ? '#edbd2a' : '#8a6700';
        x.fillText(ref ? l.d.label.replace('Mean target', 'Target').replace('Previous close', innerWidth < 720 ? 'Prev.' : 'Prev. close') : n === 1 ? Number(l.v).toLocaleString('en-GB', { maximumFractionDigits: l.v < 100 ? 2 : 1 }) : SHORT[l.d._k] || l.d.label, a.right + 8, Math.min(l.ty, a.bottom)); });
      x.restore();
    }
  });
})();
