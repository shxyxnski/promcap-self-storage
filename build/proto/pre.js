// Prototype: chart behaviour shared by every chart (runs before the dashboard script)
window.__UPRGB = '31,106,132';
(() => {
  if (typeof Chart === 'undefined') return;
  const Base = Chart, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const isPrice = (cfg) => cfg.type === 'line' && cfg.data.datasets.some((d) => d._k);
  window.__reveal = new Set();                       // chart ids whose next draw should wipe in (set when the reader changes the period)
  class PC2 extends Base {
    constructor(el, cfg) {
      const id = el && el.id, o = cfg.options = cfg.options || {};
      if (isPrice(cfg)) { cfg.$price = 1; cfg.data.datasets.forEach((d) => { if (d.borderColor === '#1f8a4c') d.borderColor = '#1f6a84'; }); if (o.scales && o.scales.y) { o.scales.y.border = { display: false }; o.scales.y.ticks = Object.assign({ maxTicksLimit: 7, padding: 8 }, o.scales.y.ticks); } o.layout = { padding: { right: innerWidth < 720 ? 76 : 82, top: 6 } }; }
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
      if (ch.config.type === 'line' && ch.tooltip && ch.tooltip.opacity && ch.tooltip.caretX) { x.save(); x.strokeStyle = 'rgba(14,47,63,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(Math.round(ch.tooltip.caretX) + .5, a.top); x.lineTo(Math.round(ch.tooltip.caretX) + .5, a.bottom); x.stroke(); x.restore(); }
      if (!ch.config._config.$price || ch.$wipe != null) return;
      // name each line at its right-hand end, so the reader does not have to match colours to a legend
      const L = []; let n = 0;
      ch.data.datasets.forEach((d, i) => { if (!ch.isDatasetVisible(i)) return; if (d._k) n++; const m = ch.getDatasetMeta(i).data; for (let j = d.data.length - 1; j >= 0; j--) if (d.data[j] != null && m[j]) { L.push({ y: m[j].y, x: m[j].x, d, v: d.data[j] }); break; } });
      L.sort((p, q) => p.y - q.y); L.forEach((l, i) => { l.ty = i && l.y < L[i - 1].ty + 14 ? L[i - 1].ty + 14 : l.y; });
      x.save(); x.textBaseline = 'middle'; x.textAlign = 'left';
      L.forEach((l) => { const ref = !l.d._k; x.fillStyle = l.d.borderColor; if (!ref) { x.beginPath(); x.arc(l.x, l.y, 3, 0, 7); x.fill(); }
        x.font = (ref || SHORT[l.d._k] === undefined || l.d.borderDash && l.d.borderDash.length ? '400' : '600') + ' 11px Geist, Helvetica, Arial, sans-serif'; if (l.d._k === 'BYG') x.fillStyle = '#8a6700';
        x.fillText(ref ? l.d.label.replace('Mean target', 'Target') : n === 1 ? Number(l.v).toLocaleString('en-GB', { maximumFractionDigits: l.v < 100 ? 2 : 1 }) : SHORT[l.d._k] || l.d.label, a.right + 8, Math.min(l.ty, a.bottom)); });
      x.restore();
    }
  });
})();
