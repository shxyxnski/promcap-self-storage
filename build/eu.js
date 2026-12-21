var INTRA = {};   // filled by live.js; declared here so charts drawn on first load can read it
// =====================================================================  European Self Storage Monitor (PromCap)
const C = { r9: '#7a0c06', r8: '#9e160d', r6: '#c41f14', r3: '#e3837b', r1: '#f7dedb', b9: '#0e2f3f', b7: '#234b97', b6: '#2e7b96', b3: '#9cc3d3', b1: '#e3eff4', acc: '#005eff', axis: '#595959', grid: '#d8dde1', zero: '#1f2a33', grey: '#9aa5ac' };
const OPS = {
  SHUR: { name: 'Shurgard', color: C.r9 },
  SAFE: { name: 'Safestore', color: C.b9 },
  BYG: { name: 'Big Yellow', color: C.r6 },
  CITY: { name: 'Cityvarasto (ref.)', color: C.b6 }
};
const OPNAME = (k) => (OPS[k] ? OPS[k].name : k);
const OP_COL = (k) => (OPS[k] ? OPS[k].color : C.grey);
const CO = DATA.co, KEYS = ['SHUR', 'SAFE', 'BYG'];
const CO_NAME = { SHUR: 'Shurgard', SAFE: 'Safestore', BYG: 'Big Yellow', CITY: 'Cityvarasto' };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmt = (n, d = 0) => n == null || isNaN(n) ? '—' : Number(n).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (n, d = 1) => n == null ? '—' : (n * 100).toFixed(d) + '%';
const sgn = (n, d = 1) => n == null ? '—' : (n >= 0 ? '+' : '−') + Math.abs(n * 100).toFixed(d) + '%';
const x1 = (n, d = 1) => n == null ? '—' : n.toFixed(d) + 'x';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dmy = (iso) => { if (!iso) return '—'; const d = new Date(iso + 'T12:00:00'); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };
const mmmyy = (iso) => { const d = new Date(iso.length === 7 ? iso + '-15T12:00:00' : iso + 'T12:00:00'); return MON[d.getMonth()] + '-' + String(d.getFullYear()).slice(2); };
const pv = (t) => ' <span class="pv ' + t + '" title="' + ({ R: 'Reported: taken directly from a source document', D: 'Derived: calculated by PromCap from reported figures', E: 'Estimated: an approximation, check before quoting', A: 'Assumed or pending: a PromCap assumption or data not yet loaded' }[t]) + '">' + t + '</span>';
const lnk = (u, t) => '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(t) + '</a>';
const T = (t, sub, kicker) => (kicker ? '<div class="kick">' + esc(kicker) + '</div>' : '') + '<h2>' + esc(t) + '</h2><div class="rule"></div>' + (sub ? '<p class="lede">' + sub + '</p>' : '');
const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const money = (k, v, d = 0) => v == null ? '—' : (CO[k].cur === 'EUR' ? '€' + fmt(v, d) : fmt(v, d) + 'p');
const eurM = (v) => v == null ? '—' : '€' + fmt(v / 1000, 2) + 'bn';
const locM = (k, v) => v == null ? '—' : (CO[k].cur === 'EUR' ? '€' : '£') + fmt(v / 1000, 2) + 'bn';
const ageD = (iso) => iso ? Math.round((new Date(DATA.today + 'T12:00:00') - new Date(iso + 'T12:00:00')) / 864e5) : null;
const COUNTRY = DATA.countries.reduce((a, c) => (a[c.iso] = c, a), {});

// =====================================================================  tabs
const TABS = [['map', 'Market Map'], ['cov', 'Coverage Universe'], ['peers', 'Listed Peers'], ['comps', 'Comps'], ['land', 'Landscape'], ['macro', 'Macro & Rates'], ['live', 'News & Calendar'], ['sources', 'Sources']];
const ROUTES = TABS.map((t) => t[0]).concat(['SHUR', 'SAFE', 'BYG']);
const state = { tab: 'map', layer: 'per1k', stores: true, cluster: true, sv: false, grp: new Set(['SHUR', 'SAFE', 'BYG', 'ARM', 'PRIV']) };
const tabsEl = document.getElementById('tabs');
TABS.forEach(([id, label]) => { const b = document.createElement('button'); b.textContent = label; b.dataset.id = id; b.setAttribute('role', 'tab'); b.onclick = () => showTab(id); tabsEl.appendChild(b); });
function moveThumb() {
  const b = tabsEl.querySelector('button[aria-selected=true]'); if (!b) return;
  const x = b.offsetLeft, w = b.offsetWidth, c = 16, th = tabsEl.querySelector('.thumb');
  th.querySelector('.l').style.transform = 'translateX(' + x + 'px)';
  th.querySelector('.r').style.transform = 'translateX(' + (x + w - c) + 'px)';
  th.querySelector('.m').style.transform = 'translateX(' + (x + c) + 'px) scaleX(' + Math.max(0, w - 2 * c) + ')';
}
window.addEventListener('resize', moveThumb);
function showTab(id, after) {
  state.tab = id;
  const top = ['SHUR', 'SAFE', 'BYG'].includes(id) ? 'cov' : id; tabsEl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.id === top)));
  moveThumb();
  const isMap = id === 'map';
  ['mapwrap', 'maptools', 'strip'].forEach((k) => { const e = document.getElementById(k); if (e) e.style.display = isMap ? '' : 'none'; });
  document.getElementById('viewwrap').style.display = isMap ? 'none' : 'block';
  if (isMap) { setTimeout(() => { map.invalidateSize(); if (after) after(); }, 0); }
  else { renderDoc(id); window.scrollTo(0, 0); if (after) after(); }
  try { history.replaceState(null, '', '#tab-' + id); } catch (e) {}
}
window.go = (id) => showTab(id);

// =====================================================================  map
const map = L.map('map', { zoomControl: true, minZoom: 3, maxZoom: 20, preferCanvas: false }).fitBounds([[35, -11], [63, 28]]);
// basemaps: every layer is allowed to over-zoom to 20 (tiles are scaled past their native zoom instead of going blank)
const esri = (p, nz) => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/' + p + '/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: nz || 19, attribution: 'Tiles &copy; Esri, HERE, Garmin, OpenStreetMap contributors' });
const BASES = {
  streets: () => L.layerGroup([esri('World_Street_Map', 19)]),
  detail: () => L.layerGroup([esri('World_Topo_Map', 19)]),
  sat: () => L.layerGroup([esri('World_Imagery', 19), esri('Reference/World_Transportation', 19), esri('Reference/World_Boundaries_and_Places', 19)]),
  satclean: () => L.layerGroup([esri('World_Imagery', 19)]),
  dark: () => L.layerGroup([esri('Canvas/World_Dark_Gray_Base', 16), esri('Canvas/World_Dark_Gray_Reference', 16)]),
  light: () => L.layerGroup([esri('Canvas/World_Light_Gray_Base', 16), esri('Canvas/World_Light_Gray_Reference', 16)])
};
const BCACHE = {}; const getBase = (k) => BCACHE[k] || (BCACHE[k] = BASES[k]());
let baseKey = null, base = null;
function setBase() {
  const sel = document.getElementById('fBase').value;
  let k = sel === 'auto' ? (map.getZoom() >= 8 ? 'streets' : 'light') : sel; if (k === 'light' && window.__DARK) k = 'dark';
  if (k === baseKey) return;
  if (base) map.removeLayer(base);
  baseKey = k; base = getBase(k).addTo(map);
}
const LAYERS = {
  per1k: { label: 'Storage space per 1,000 people (sq m)', unit: 'sq m per 1,000 people', tag: 'D', ramp: [C.r1, C.r9], f: (c) => c.per1k, fmt: (v) => fmt(v, 0) },
  occ: { label: 'Average occupancy (FEDESSA 2025)', unit: 'occupancy', tag: 'R', ramp: [C.b1, C.b9], f: (c) => c.occ, fmt: (v) => pct(v) },
  rent: { label: 'Average net rent (€ per sq m a year)', unit: '€ per sq m a year', tag: 'R', ramp: [C.b1, C.b9], f: (c) => c.rent, fmt: (v) => '€' + fmt(v) },
  space: { label: 'Total storage space (m sq m)', unit: 'm sq m', tag: 'R', ramp: [C.r1, C.r9], f: (c) => c.space / 1e6, fmt: (v) => fmt(v, 2) + 'm sq m' },
  none: { label: 'No country shading', none: true }
};
const interp = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return 'rgb(' + A.map((x, i) => Math.round(x + (B[i] - x) * t)).join(',') + ')'; };
const choro = L.geoJSON(DATA.geo, {
  style: () => ({ weight: 0.7, color: '#ffffff', fillOpacity: 0.5 }),
  onEachFeature: (f, lyr) => {
    lyr.on('mouseover', () => { if (!LAYERS[state.layer].none) lyr.setStyle({ weight: 2, color: C.acc }); });
    lyr.on('mouseout', () => { if (!LAYERS[state.layer].none) lyr.setStyle({ weight: 0.7, color: window.__DARK ? '#101a20' : '#ffffff' }); });
    lyr.on('click', () => { if (map.getZoom() < 8 && !state.sv) openCountry(f.properties.iso, f.properties.name); });
    lyr.bindTooltip(() => { const L0 = LAYERS[state.layer], c = COUNTRY[f.properties.iso], v = c && !L0.none ? L0.f(c) : null; return '<b>' + esc(f.properties.name) + '</b>' + (L0.none ? '' : '<br>' + (v == null ? 'Not in the FEDESSA survey' : L0.fmt(v) + ' · ' + esc(L0.unit))); }, { className: 'tt tt-c', sticky: true });
  }
}).addTo(map);
function styleChoro() {
  mcE.classList.toggle('zoomed', map.getZoom() >= 8);
  const L0 = LAYERS[state.layer];
  if (L0.none) { choro.eachLayer((lyr) => { lyr.setStyle({ fillOpacity: 0, opacity: 0.5, weight: 0.6, color: '#9aa5ac' }); }); legend(); return; }
  const vals = DATA.countries.map(L0.f).filter((v) => v != null);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const z = map.getZoom(), op = z >= 8 ? 0 : !state.stores ? 0.72 : z >= 7 ? 0.12 : z >= 6 ? 0.3 : 0.45;
  choro.eachLayer((lyr) => {
    const c = COUNTRY[lyr.feature.properties.iso], v = c ? L0.f(c) : null;
    lyr.setStyle({ weight: z >= 8 ? 0 : 0.7, color: window.__DARK ? '#101a20' : '#ffffff', opacity: 1, fillOpacity: v == null ? (z >= 8 ? 0 : 0.18) : op, fillColor: v == null ? (window.__DARK ? '#3a4b56' : '#cfd5d9') : interp(L0.ramp[0], L0.ramp[1], hi > lo ? (v - lo) / (hi - lo) : 0.5) });
  });
  legend();
}

// ---------------------------------------------------------------- exact store locations
// groups: listed operators in house colours; private chains share one muted colour
const SG = {
  SHUR: { name: 'Shurgard', color: C.r9, listed: 'SHUR' },
  SAFE: { name: 'Safestore', color: C.b9, listed: 'SAFE' },
  BYG: { name: 'Big Yellow', color: '#e0a400', listed: 'BYG' },
  ARM: { name: 'Armadillo (Big Yellow)', color: '#b98a00', listed: 'BYG' },
  PRIV: { name: 'Private chains', color: '#7f97a6' }
};
const BRAND = { Access: 'Access Self Storage', UKSC: 'UK Storage Company', Homebox: 'Homebox', Annexx: 'Annexx', Bluespace: 'Bluespace', OhMyBox: 'OhMyBox', MyPlace: 'MyPlace SelfStorage', Storebox: 'Storebox', SHUR: 'Shurgard', SAFE: 'Safestore', BYG: 'Big Yellow', ARM: 'Armadillo' };
const grpOf = (b) => SG[b] ? b : 'PRIV';
const ST = DATA.stores.map((r) => ({ b: r[0], g: grpOf(r[0]), lat: r[1], lon: r[2], cc: r[3], city: r[4], pc: r[5] || '', addr: r[6] || '' }));
const GROUPS = ['SHUR', 'SAFE', 'BYG', 'ARM', 'PRIV'];
{ const n = document.getElementById('nStores'); if (n) n.textContent = fmt(ST.length); }
const EX = { vis: [], layer: null };
const exRend = L.canvas({ padding: 0.3 }), selRend = L.svg();
let selRing = null, miniMap = null;
function drawStores() {
  if (EX.layer) map.removeLayer(EX.layer);
  if (!state.stores) { EX.vis = []; strip(); legend(); return; }
  EX.layer = state.cluster ? L.markerClusterGroup({ maxClusterRadius: 48, showCoverageOnHover: false, spiderfyOnMaxZoom: false, zoomToBoundsOnClick: true, disableClusteringAtZoom: 11, chunkedLoading: true,
    iconCreateFunction(cl) {
      const ms = cl.getAllChildMarkers(), n = ms.length, by = {};
      ms.forEach((m) => { by[m.options.g] = (by[m.options.g] || 0) + 1; });
      const top = Object.keys(by).sort((a, b) => by[b] - by[a])[0];
      const listed = n - (by.PRIV || 0);
      const s = Math.round(26 + Math.min(30, Math.sqrt(n) * 2.2));
      return L.divIcon({ className: '', iconSize: [s, s], html: '<div class="clus" style="width:' + s + 'px;height:' + s + 'px;font-size:' + (n > 99 ? 12 : 13) + 'px;background:' + SG[top].color + ';box-shadow:0 0 0 1px ' + SG[top].color + '" title="' + n + ' stores, ' + listed + ' run by the covered companies">' + fmt(n) + '</div>' });
    } }) : L.layerGroup();
  EX.vis = ST.filter((r) => state.grp.has(r.g));
  EX.vis.forEach((r) => {
    const m = L.circleMarker([r.lat, r.lon], { g: r.g, renderer: exRend, radius: r.g === 'PRIV' ? 3.4 : 4.4, weight: 0.8, color: '#ffffff', fillColor: SG[r.g].color, fillOpacity: 0.95 });
    r._m = m; EX.layer.addLayer(m);
  });
  EX.layer.addTo(map); sizeStores();
  strip(); legend();
}
function hitStore(ev) {
  if (!state.stores || !EX.vis.length || state.tab !== 'map') return null;
  if (ev.target.closest && ev.target.closest('.leaflet-marker-icon, .leaflet-control, #panel, #layerui, #jump, .leaflet-popup')) return null;
  const p = map.mouseEventToContainerPoint(ev), b = map.getBounds().pad(0.02);
  let best = null, bd = 9 * 9;
  for (const r of EX.vis) {
    if (!b.contains([r.lat, r.lon])) continue;
    const c = map.latLngToContainerPoint([r.lat, r.lon]), dx = c.x - p.x, dy = c.y - p.y, dd = dx * dx + dy * dy;
    if (dd < bd && map.hasLayer(r._m)) { bd = dd; best = r; }
  }
  return best;
}
const mcE = map.getContainer(); let downAt = null, hovR = null, raf = 0;
const hoverTip = L.tooltip({ className: 'tt', direction: 'top', offset: [0, -5] });
mcE.addEventListener('mousedown', (e) => { downAt = [e.clientX, e.clientY]; }, true);
mcE.addEventListener('click', (e) => {
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
  const r = hitStore(e);
  if (r) { e.stopPropagation(); e.preventDefault(); openStore(r); return; }
  if (state.sv && state.tab === 'map' && !(e.target.closest && e.target.closest('.leaflet-marker-icon, .leaflet-control, #panel, #layerui, #jump, .leaflet-popup'))) { e.stopPropagation(); e.preventDefault(); openSV(map.mouseEventToLatLng(e)); }
}, true);
mcE.addEventListener('mousemove', (e) => {
  if (raf) return; raf = requestAnimationFrame(() => {
    raf = 0; const r = hitStore(e);
    if (r === hovR) return; hovR = r;
    if (r) { mcE.style.cursor = 'pointer'; hoverTip.setLatLng([r.lat, r.lon]).setContent('<b>' + esc(BRAND[r.b] || r.b) + '</b> · ' + esc(r.city || r.cc) + '<br><span style="opacity:.7">Click for photos and data</span>'); hoverTip.addTo(map); }
    else { mcE.style.cursor = ''; map.removeLayer(hoverTip); }
  });
});
mcE.addEventListener('mouseleave', () => { hovR = null; mcE.style.cursor = ''; map.removeLayer(hoverTip); });
const km = (a, b, c, d) => { const R = 6371, t = Math.PI / 180, x = Math.sin((c - a) * t / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin((d - b) * t / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const row = (a, b, tag) => '<tr><td>' + a + '</td><td class="num" style="white-space:normal">' + b + (tag ? pv(tag) : '') + '</td></tr>';
const panel = document.getElementById('panel');
window.closePanel = () => { panel.classList.remove('open'); if (selRing) { map.removeLayer(selRing); selRing = null; } if (miniMap) { miniMap.remove(); miniMap = null; } };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });
function openSV(ll) {
  if (miniMap) { miniMap.remove(); miniMap = null; }
  if (selRing) map.removeLayer(selRing);
  selRing = L.circleMarker(ll, { renderer: selRend, radius: 9, color: C.acc, weight: 3, fill: false, interactive: false }).addTo(map);
  const p = ll.lat.toFixed(5) + ',' + ll.lng.toFixed(5);
  const near = ST.map((x) => [x, km(ll.lat, ll.lng, x.lat, x.lon)]).filter((a) => a[1] <= 3).sort((a, b) => a[1] - b[1]).slice(0, 8);
  panel.innerHTML = '<button class="x" aria-label="Close" onclick="closePanel()">✕</button><div class="ph"><h2>Street View</h2><div class="sub">' + p + ' · click elsewhere on the map to move</div></div><div class="bd">' +
    '<div class="pics"><div class="pic" style="height:300px"><iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen title="Street View" src="https://maps.google.com/maps?q=&layer=c&cbll=' + p + '&cbp=11,0,0,0,0&output=svembed"></iframe><span class="lab">Street View</span></div>' +
    '<div class="pic" style="height:170px"><div class="mini" id="miniMap"></div><span class="lab">Aerial</span></div></div>' +
    '<p class="picnote">' + lnk('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + p, 'Full-screen Street View') + ' · ' + lnk('https://www.google.com/maps/@' + p + ',18z', 'Google Maps here') + '</p>' +
    (near.length ? '<div class="cap">Mapped stores within 3 km</div><table class="t"><tbody>' + near.map(([x, d]) => '<tr data-st="' + ST.indexOf(x) + '" style="cursor:pointer"><td><span class="opdot sm" style="background:' + SG[x.g].color + ';border-radius:50%"></span> ' + esc(BRAND[x.b] || x.b) + (x.addr ? ', ' + esc(x.addr) : '') + '</td><td class="num">' + d.toFixed(1) + ' km</td></tr>').join('') + '</tbody></table>' : '<p class="note">No mapped store within 3 km.</p>') + '</div>';
  panel.classList.add('open');
  panel.querySelectorAll('[data-st]').forEach((tr) => tr.onclick = () => { const x = ST[+tr.dataset.st]; map.setView([x.lat, x.lon], Math.max(map.getZoom(), 16)); openStore(x); });
  setTimeout(() => { const el = document.getElementById('miniMap'); if (!el) return; miniMap = L.map(el, { zoomControl: false, attributionControl: false, scrollWheelZoom: false }).setView(ll, 18); esri('World_Imagery').addTo(miniMap); L.circleMarker(ll, { radius: 6, color: '#fff', weight: 2, fillColor: C.acc, fillOpacity: 1 }).addTo(miniMap); }, 30);
}
document.getElementById('fSV').onchange = (e) => { state.sv = e.target.checked; mcE.classList.toggle('svmode', state.sv); };
function openStore(r) {
  if (miniMap) { miniMap.remove(); miniMap = null; }
  if (selRing) map.removeLayer(selRing);
  selRing = L.circleMarker([r.lat, r.lon], { renderer: selRend, radius: 11, color: C.r6, weight: 3, fill: false, interactive: false }).addTo(map);
  const ll = r.lat.toFixed(5) + ',' + r.lon.toFixed(5);
  const sv = 'https://maps.google.com/maps?q=&layer=c&cbll=' + ll + '&cbp=11,0,0,0,0&output=svembed';
  const svFull = 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + ll;
  const gmap = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((BRAND[r.b] || r.b) + ' ' + (r.addr ? r.addr + ' ' : '') + (r.city || '') + ' ' + ll);
  const near = ST.filter((x) => x !== r && Math.abs(x.lat - r.lat) < 0.05 && Math.abs(x.lon - r.lon) < 0.08 && km(r.lat, r.lon, x.lat, x.lon) <= 5);
  const by = {}; near.forEach((x) => { by[x.b] = (by[x.b] || 0) + 1; });
  const same = near.filter((x) => SG[x.g].listed && SG[x.g].listed === SG[r.g].listed || (!SG[r.g].listed && x.b === r.b)).length;
  const nearest = near.filter((x) => (SG[x.g].listed || x.b) !== (SG[r.g].listed || r.b)).map((x) => [x, km(r.lat, r.lon, x.lat, x.lon)]).sort((a, b) => a[1] - b[1])[0];
  const ent = Object.entries(by).sort((a, b) => b[1] - a[1]);
  const bars = near.length ? '<div class="bars">' + ent.map(([o, n]) => '<i style="width:' + (n / near.length * 100) + '%;background:' + SG[grpOf(o)].color + '" title="' + esc(BRAND[o] || o) + ': ' + n + '"></i>').join('') + '</div><div class="note" style="margin:0">' + ent.map(([o, n]) => esc(BRAND[o] || o) + ' ' + n).join(' · ') + '</div>' : '';
  const c = COUNTRY[r.cc], lk = SG[r.g].listed, co = lk ? CO[lk] : null, sh = r.g === 'SHUR' ? DATA.foot.SHUR[r.cc] : null;
  let h = '<button class="x" aria-label="Close" onclick="closePanel()">✕</button><div class="ph"><h2>' + esc(BRAND[r.b] || r.b) + (r.city ? ' · ' + esc(r.city) : '') + '</h2><div class="sub"><span class="op" style="background:' + SG[r.g].color + '"></span>' + (lk ? 'Covered company (' + lk + ')' : 'Private operator') + ' · ' + esc(c ? c.name : r.cc) + ' · exact location' + pv('R') + '</div></div><div class="bd">' +
    (r.addr || r.pc ? '<p class="note" style="margin:0 0 8px">' + esc([r.addr, r.pc, r.city].filter(Boolean).join(', ')) + '</p>' : '') +
    '<p style="margin:0 0 8px"><button class="btn xs" id="zoomStore">Zoom map to this store</button></p><div class="pics"><div class="pic" style="height:260px"><iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen title="Street View near this store" src="' + esc(sv) + '"></iframe><span class="lab">Street View</span></div>' +
    '<div class="pic" style="height:170px"><div class="mini" id="miniMap"></div><span class="lab">Aerial</span></div></div>' +
    '<p class="picnote">Nearest Google panorama; Esri World Imagery. ' + lnk(svFull, 'Full-screen Street View') + ' · ' + lnk(gmap, 'Google Maps') + '</p>' +
    '<div class="cap" style="margin-top:4px">Competition within 5 km (mapped stores)</div><table class="t"><tbody>' +
    row('Other mapped stores', fmt(near.length), 'D') + row(lk ? 'Same company' : 'Same brand', fmt(same), 'D') + row('Competitors', fmt(near.length - same), 'D') +
    (nearest ? row('Nearest competitor', esc(BRAND[nearest[0].b] || nearest[0].b) + ', ' + nearest[1].toFixed(1) + ' km', 'D') : '') + '</tbody></table>' + bars;
  if (sh) h += '<div class="cap">Shurgard in ' + esc(c ? c.name : r.cc) + ', Q3-26</div><table class="t"><tbody>' + row('Property revenue', '€' + fmt(sh.rev, 1) + 'm, ' + sgn(sh.g) + ' CER', 'R') + row('Same-store revenue', sgn(sh.ss_g), 'R') + row('Same-store occupancy', pct(sh.ss_occ) + ' (' + (sh.occ_chg >= 0 ? '+' : '−') + Math.abs(sh.occ_chg * 100).toFixed(1) + 'pp y/y)', 'R') + row('Same-store in-place rent', '€' + fmt(sh.rent, 1) + ' per sq m, ' + sgn(sh.rent_g) + ' CER', 'R') + '</tbody></table>';
  if (r.g === 'SAFE') { const m = DATA.safe_mkt[0]; h += '<div class="cap">Safestore UK, Q4-26</div><table class="t"><tbody>' + row('LFL revenue', sgn(m.lfl), 'R') + row('LFL closing occupancy', pct(m.occ_lfl), 'R') + row('Average rate', m.rate + ' per sq ft, ' + sgn(m.rate_g), 'R') + row('RevPAF', sgn(m.revpaf_g), 'R') + '</tbody></table>'; }
  if (lk === 'BYG') { const X = DATA.extra.BYG; h += '<div class="cap">Big Yellow, H1 FY27</div><table class="t"><tbody>' + row('LFL store revenue: London / SE commuter / regional', sgn(X.lfl_london) + ' / ' + sgn(X.lfl_se) + ' / ' + sgn(X.lfl_reg), 'R') + row(r.g === 'ARM' ? 'Armadillo closing occupancy' : 'Same-store (80) occupancy', pct(r.g === 'ARM' ? X.arm_occ : X.ss_occ), 'R') + row('LFL occupancy gap y/y, mid-Nov', '−' + Math.abs(X.gap_dec * 100).toFixed(1) + 'pp', 'R') + '</tbody></table>'; }
  if (co) h += '<div class="cap">' + esc(co.name) + '</div><table class="t"><tbody>' + row('Price / EPRA NTA', x1(co.pnta, 2), 'D') + row('Dividend yield', pct(co.yld), 'D') + row('LTV', pct(co.ltv), 'R') + row(esc(co.lfl_lbl), sgn(co.lfl), 'R') + '</tbody></table>';
  if (c) h += '<div class="cap">' + esc(c.name) + ' market (FEDESSA 2025)</div><table class="t"><tbody>' + row('Occupancy', pct(c.occ), 'R') + row('Net rent', '€' + fmt(c.rent) + ' per sq m a year', 'R') + row('Space per 1,000 people', fmt(c.per1k) + ' sq m', 'D') + '</tbody></table>';
  h += '<p class="note" style="margin-top:10px">Location: ' + (r.g === 'BYG' || r.g === 'ARM' ? 'OpenStreetMap or the bigyellow.co.uk store page' : r.g === 'SHUR' || (r.g === 'SAFE' && r.cc !== 'GB') ? 'the company\'s own store finder, 21 Dec 2026' : 'All The Places scrape of the operator website') + '. Competition counts only stores on this map, so they understate independents.</p></div>';
  panel.innerHTML = h; panel.classList.add('open');
  document.getElementById('zoomStore').onclick = () => map.setView([r.lat, r.lon], 18);
  setTimeout(() => {
    const el = document.getElementById('miniMap'); if (!el) return;
    miniMap = L.map(el, { zoomControl: false, attributionControl: false, dragging: true, scrollWheelZoom: false }).setView([r.lat, r.lon], 17);
    esri('World_Imagery').addTo(miniMap);
    L.circleMarker([r.lat, r.lon], { radius: 7, color: '#fff', weight: 2, fillColor: SG[r.g].color, fillOpacity: 1 }).addTo(miniMap);
  }, 30);
}
function legend() {
  const L0 = LAYERS[state.layer];
  let h = '';
  if (!L0.none) {
    const vals = DATA.countries.map(L0.f).filter((v) => v != null), lo = Math.min(...vals), hi = Math.max(...vals);
    h += '<div class="lg-t">' + esc(L0.label) + pv(L0.tag) + '</div><div class="ramp" style="background:linear-gradient(90deg,' + L0.ramp[0] + ',' + L0.ramp[1] + ')"></div><div class="lg-r"><span>' + L0.fmt(lo) + '</span><span>' + L0.fmt(hi) + '</span></div>';
  }
  const cnt = (g) => ST.filter((r) => r.g === g).length;
  h += '<div class="lg-t" style="margin-top:' + (L0.none ? 0 : 10) + 'px">Stores (exact locations)</div>' + GROUPS.map((g) => '<label class="lg-row' + (state.grp.has(g) ? '' : ' off') + '"><input type="checkbox" data-g="' + g + '"' + (state.grp.has(g) ? ' checked' : '') + '> <span class="opdot sm" style="background:' + SG[g].color + ';border-radius:50%"></span> ' + esc(SG[g].name) + ' <span class="lg-n">' + fmt(cnt(g)) + '</span></label>').join('') +
    '<p class="note">Big Yellow: 84 of 115 stores located. Safestore: all markets, including OhMyBox! (Spain), EasyBox (Italy, Nuveen JV) and Germany (Carlyle JV). Private chains: Access, UK Storage Co, Homebox, Annexx, Bluespace, MyPlace, Storebox.</p>';
  document.getElementById('legend').innerHTML = h;
  document.querySelectorAll('#legend input[data-g]').forEach((cb) => cb.onchange = () => { cb.checked ? state.grp.add(cb.dataset.g) : state.grp.delete(cb.dataset.g); drawStores(); });
}
document.getElementById('fLayer').onchange = (e) => { state.layer = e.target.value; styleChoro(); };
document.getElementById('fStores').onchange = (e) => { state.stores = e.target.checked; drawStores(); styleChoro(); };
document.getElementById('fCluster').onchange = (e) => { state.cluster = e.target.checked; drawStores(); };
document.getElementById('fBase').onchange = () => { setBase(); styleChoro(); };
const JUMPS = [['All Europe', [[35, -11], [63, 28]]], ['UK', [[49.8, -8.5], [58.8, 2]]], ['London', [[51.25, -0.6], [51.72, 0.35]]], ['Paris', [[48.6, 1.9], [49.1, 2.8]]], ['Benelux', [[49.4, 2.4], [53.6, 7.3]]], ['Germany & Austria', [[46.3, 5.8], [55, 17.2]]], ['Iberia', [[36, -9.6], [43.9, 3.4]]], ['Nordics', [[54.5, 4.5], [64, 31]]]];
const jump = document.getElementById('jump');
JUMPS.forEach(([n, bb]) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { jump.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); map.fitBounds(bb); }; jump.appendChild(b); });
function openCountry(iso, nm) {
  const c = COUNTRY[iso], name = c ? c.name : nm;
  const eu = DATA.countries, avgOcc = eu.reduce((a, x) => a + x.occ * x.space, 0) / eu.reduce((a, x) => a + x.space, 0);
  const here = ST.filter((r) => r.cc === iso), by = {}; here.forEach((r) => { by[r.b] = (by[r.b] || 0) + 1; });
  let h = '<button class="x" aria-label="Close" onclick="closePanel()">✕</button><div class="ph"><h2>' + esc(name) + '</h2><div class="sub">Country profile</div></div><div class="bd">';
  if (c) {
    const rank = [...eu].sort((a, b) => b.per1k - a.per1k).findIndex((x) => x.iso === iso) + 1;
    h += '<div class="cap" style="margin-top:0">Market (FEDESSA / CBRE, Mar 2025)</div><table class="t"><tbody>' +
      row('Storage space', fmt(c.space / 1e6, 2) + 'm sq m', 'R') + row('Space per 1,000 people', fmt(c.per1k) + ' sq m (rank ' + rank + ' of ' + eu.length + ')', 'D') +
      row('Average occupancy', pct(c.occ) + ' (Europe ' + pct(avgOcc) + ')', 'R') + row('Average net rent', '€' + fmt(c.rent) + ' per sq m a year', 'R') + row('Population', fmt(c.pop, 1) + 'm', 'E') + '</tbody></table>';
  } else h += '<p class="note">Not in the FEDESSA survey.</p>';
  const rep = Object.keys(DATA.foot).filter((k) => DATA.foot[k][iso]);
  if (rep.length) h += '<div class="cap">Reported footprint</div><table class="t"><tbody>' + rep.map((k) => { const r = DATA.foot[k][iso]; return row(esc(OPNAME(k)), r.stores ? fmt(r.stores) + ' stores' + (r.note ? '<br><span class="note">' + esc(r.note) + '</span>' : '') : '€' + fmt(r.rev, 1) + 'm revenue Q3-26 (' + sgn(r.g) + ' CER)', 'R'); }).join('') + '</tbody></table>';
  if (here.length) h += '<div class="cap">Mapped stores (' + fmt(here.length) + ')</div><table class="t"><tbody>' + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([b, n]) => row('<span class="opdot sm" style="background:' + SG[grpOf(b)].color + ';border-radius:50%"></span> ' + esc(BRAND[b] || b), fmt(n), 'R')).join('') + '</tbody></table>';
  const s = DATA.foot.SHUR[iso];
  if (s) h += '<div class="cap">Shurgard in ' + esc(name) + ', Q3-26 (CER)</div><table class="t"><tbody>' + row('All-store revenue growth', sgn(s.g), 'R') + row('Like-for-like revenue growth', sgn(s.lfl), 'R') + row('Same-store revenue growth', sgn(s.ss_g), 'R') + row('Same-store occupancy', pct(s.ss_occ) + ' (' + (s.occ_chg >= 0 ? '+' : '−') + Math.abs(s.occ_chg * 100).toFixed(1) + 'pp y/y)', 'R') + row('Same-store in-place rent', '€' + fmt(s.rent, 1) + ' (' + sgn(s.rent_g) + ')', 'R') + '</tbody></table><p class="note">' + lnk(DATA.quartr.SHUR_Q3_cty, 'Shurgard Q3-26 country table (Quartr)') + '</p>';
  if (!rep.length && !here.length) h += '<p class="note" style="margin-top:12px">No covered company and no mapped chain here.</p>';
  h += '</div>';
  panel.innerHTML = h; panel.classList.add('open');
}
function openCompany(k) {
  const c = CO[k];
  const h = '<button class="x" aria-label="Close" onclick="closePanel()">✕</button><div class="ph"><h2>' + esc(c.name) + '</h2><div class="sub">' + esc(c.tk) + ' · ' + esc(c.exch) + ' · ' + esc(c.countries) + '</div></div><div class="bd">' +
    '<div class="cap" style="margin-top:0">Operations</div><table class="t"><tbody>' + row('Stores', fmt(c.stores) + ' (' + esc(c.area) + ')', 'R') + row(esc(c.lfl_lbl), sgn(c.lfl), 'R') + row(esc(c.occ_lbl), pct(c.occ), 'R') + row(esc(c.rentg_lbl), sgn(c.rentg), 'R') + '</tbody></table>' +
    '<div class="cap">Valuation (price ' + dmy(c.px_date) + ')</div><table class="t"><tbody>' + row('Share price', money(k, c.px, k === 'SHUR' ? 2 : 0), 'R') + row('Market cap', locM(k, c.mcap), 'D') + row('Price / EPRA NTA', x1(c.pnta, 2), 'D') + row('P/E (EPRA earnings)', x1(c.pe), 'D') + row('Dividend yield', pct(c.yld), 'D') + row('LTV', pct(c.ltv), 'R') + '</tbody></table>' +
    '<p class="note">' + esc(c.guide) + '. Next: ' + esc(c.next) + '.</p><p><a href="#" onclick="showTab(\'' + k + '\');return false">Open the ' + esc(c.short) + ' profile →</a></p></div>';
  panel.innerHTML = h; panel.classList.add('open');
}
function strip() {
  const M = DATA.macro.eu_storage, b = map.getBounds();
  const inView = EX.vis.filter((r) => b.contains([r.lat, r.lon]));
  const listed = inView.filter((r) => r.g !== 'PRIV').length;
  const t = [[fmt(M.stores), 'Facilities in Europe', 'R'], [pct(M.occ_2026), 'Avg occupancy 2026', 'R'], [fmt(inView.length), 'Mapped stores in view', 'D'],
    [inView.length ? pct(listed / inView.length, 0) : '—', 'Covered cos. in view', 'D'], [fmt(KEYS.reduce((a, k) => a + CO[k].stores, 0)), 'Stores, 3 names', 'R'], [eurM(KEYS.reduce((a, k) => a + CO[k].mcap_eur, 0)), 'Market cap, 3 names', 'D']];
  document.getElementById('strip').innerHTML = t.map((x) => '<div class="k"><div class="l">' + esc(x[1]) + pv(x[2]) + '</div><div class="v">' + x[0] + '</div></div>').join('');
}
map.on('moveend', strip);
let lastZ = map.getZoom(); map.on('zoomend', () => { const z = map.getZoom(); setBase(); if ([6, 7, 8].some((t) => (z >= t) !== (lastZ >= t))) styleChoro(); if ((z >= 13) !== (lastZ >= 13)) sizeStores(); lastZ = z; });
function sizeStores() { const big = map.getZoom() >= 13; EX.vis.forEach((r) => r._m && r._m.setRadius(big ? (r.g === 'PRIV' ? 7 : 9) : (r.g === 'PRIV' ? 3.4 : 4.4))); }

// =====================================================================  charts and tables
// =====================================================================  charts and tables
const CH = {};
const HAS_CHART = typeof Chart !== 'undefined';
if (HAS_CHART) {
  Chart.defaults.font.family = 'Geist, Helvetica, "Helvetica Neue", Arial, sans-serif'; Chart.defaults.font.size = 11; Chart.defaults.color = C.axis;
  Chart.defaults.maintainAspectRatio = false; Chart.defaults.animation = false;
  Chart.defaults.plugins.legend.position = 'bottom'; Chart.defaults.plugins.legend.labels.boxWidth = 10; Chart.defaults.plugins.legend.labels.boxHeight = 10;
  Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(14,47,63,0.94)'; Chart.defaults.plugins.tooltip.cornerRadius = 2;
  Chart.defaults.elements.bar.borderRadius = 0; Chart.defaults.elements.point.radius = 3; Chart.defaults.elements.line.borderWidth = 2; Chart.defaults.elements.line.tension = 0.25;
  // country names on the rent and occupancy chart: inside large bubbles, otherwise on whichever side is free
  Chart.register({ id: 'names', afterDatasetsDraw(ch) {
    if (ch.canvas.id !== 'cFed') return;
    const x = ch.ctx, A = ch.chartArea, B = ch.data.datasets.map((d, i) => { const m = ch.getDatasetMeta(i).data[0]; return { n: d.label, x: m.x, y: m.y, r: d.data[0].r }; }), used = [];
    const hit = (p, q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1];
    x.save(); x.font = '12px ' + Chart.defaults.font.family; x.textBaseline = 'middle';
    B.slice().sort((p, q) => q.r - p.r).forEach((b) => { const w = x.measureText(b.n).width, h = 14;
      const c = [[b.x + b.r + 5, b.y], [b.x - b.r - 5 - w, b.y], [b.x - w / 2, b.y - b.r - 10], [b.x - w / 2, b.y + b.r + 10]]; if (w + 8 < b.r * 2) c.unshift([b.x - w / 2, b.y, 1]);
      for (const p of c) { const box = [p[0] - 2, p[1] - h / 2, p[0] + w + 2, p[1] + h / 2]; if (box[0] < A.left || box[2] > A.right || box[1] < A.top || box[3] > A.bottom || used.some((u) => hit(box, u)) || (!p[2] && B.some((o) => hit(box, [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r])))) continue;
        used.push(box); x.fillStyle = p[2] ? '#fff' : window.__DARK ? '#d3dce1' : '#1f2a33'; x.fillText(b.n, p[0], p[1]); break; } });
    x.restore(); } });
  Chart.register({ id: 'whiteBg', beforeDraw(ch) { const x = ch.ctx; x.save(); x.globalCompositeOperation = 'destination-over'; x.fillStyle = window.__DARK ? '#101a20' : '#fff'; x.fillRect(0, 0, ch.width, ch.height); x.restore(); } });
}
function vchart(id, type, labels, datasets, o = {}) {
  const el = document.getElementById(id); if (!el) return;
  if (!HAS_CHART) { el.parentElement.innerHTML = '<p class="note">Charts need Chart.js. The figures are in the tables.</p>'; return; }
  if (CH[id]) CH[id].destroy();
  const horiz = !!o.horizontal;
  const valAx = { beginAtZero: o.zero !== false, grid: { color: C.grid, drawTicks: false }, border: { display: false }, ticks: { padding: 6, callback: o.tick || ((v) => fmt(v, o.dp == null ? (Math.abs(v) < 10 && v % 1 ? 1 : 0) : o.dp)) }, title: { display: !!o.yTitle, text: o.yTitle || '' } };
  if (o.min != null) valAx.min = o.min; if (o.max != null) valAx.max = o.max;
  const catAx = { grid: { display: false }, ticks: { autoSkip: true, maxRotation: 0 }, title: { display: !!o.xTitle, text: o.xTitle || '' } };
  if (o.scatter) { catAx.type = 'linear'; catAx.grid = { color: C.grid, drawTicks: false }; catAx.ticks = { callback: o.xtick || ((v) => fmt(v)) }; if (o.xmin != null) catAx.min = o.xmin; if (o.xmax != null) catAx.max = o.xmax; }
  const scales = horiz ? { x: valAx, y: catAx } : { x: catAx, y: valAx };
  CH[id] = new Chart(el, { type, data: { labels, datasets }, options: { indexAxis: horiz ? 'y' : 'x', scales, interaction: { mode: o.scatter ? 'nearest' : 'index', intersect: !!o.scatter }, plugins: { legend: { display: o.legend !== false }, tooltip: o.tooltip || {} }, spanGaps: true } });
}
const bar = (label, data, color, extra = {}) => Object.assign({ label, data, backgroundColor: color, borderWidth: 0, categoryPercentage: 0.75, barPercentage: 0.9 }, extra);
const line = (label, data, color, extra = {}) => Object.assign({ label, data, borderColor: color, backgroundColor: color, fill: false }, extra);
const chartBox = (id, cap, src, tall) => '<div class="chartcell"><div class="cap">' + cap + '<span class="act"><button class="btn xs" data-png="' + id + '">PNG</button></span></div><div class="chart' + (tall ? ' tall' : '') + '"><canvas id="' + id + '"></canvas></div>' + (src ? '<div class="src">' + src + '</div>' : '') + '</div>';
// table: cols {h, hh (html header), f(row), num, html, heat:'hi'|'lo', sort}
function tblX(cols, rows, band, id) {
  const tid = id || 't' + Math.random().toString(36).slice(2, 8);
  return '<div class="tw"><div class="tact"><button class="btn xs" data-csv="' + tid + '">CSV</button></div><table class="t" id="' + tid + '"><thead>' + (band ? '<tr class="band"><th colspan="' + cols.length + '">' + esc(band) + '</th></tr>' : '') + '<tr>' + cols.map((c, i) => '<th class="' + (c.num ? 'num' : '') + '" data-i="' + i + '"' + (c.heat ? ' data-heat="' + c.heat + '"' : '') + ' title="Click to sort">' + (c.hh || esc(c.h)) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((r) => '<tr>' + cols.map((c) => { const v = c.f(r); return '<td class="' + (c.num ? 'num' : '') + (v === '—' ? ' na' : '') + '">' + (c.html ? v : esc(v)) + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>';
}
const numOf = (s) => { const m = String(s).replace(/<[^>]+>/g, '').replace(/[−–]/g, '-').replace(/[,€£$x%p]/g, '').match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null; };
function decorate(root) {
  root.querySelectorAll('table.t').forEach((t) => {
    t.querySelectorAll('thead th[data-heat]').forEach((th) => {
      const i = +th.dataset.i, cells = [...t.querySelectorAll('tbody tr')].map((r) => r.children[i]).filter(Boolean), vals = cells.map((c) => numOf(c.textContent)).filter((v) => v != null);
      if (vals.length < 2) return; const lo = Math.min(...vals), hi = Math.max(...vals);
      cells.forEach((c) => { const v = numOf(c.textContent); if (v == null || hi === lo) return; let s = (v - lo) / (hi - lo); if (th.dataset.heat === 'lo') s = 1 - s; c.style.background = 'rgba(46,123,150,' + (0.06 + s * 0.22).toFixed(2) + ')'; });
    });
    t.querySelectorAll('thead tr:last-child th').forEach((th, i) => th.onclick = () => {
      const body = t.querySelector('tbody'), rows = [...body.querySelectorAll('tr')], dir = th.getAttribute('aria-sort') === 'descending' ? 1 : -1;
      t.querySelectorAll('thead th').forEach((x) => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', dir === 1 ? 'ascending' : 'descending');
      rows.sort((a, b) => { const A = a.children[i].textContent.trim(), B = b.children[i].textContent.trim(), na = numOf(A), nb = numOf(B);
        if (na == null && nb == null) return dir * A.localeCompare(B); if (na == null) return 1; if (nb == null) return -1; return dir * (na - nb); });
      rows.forEach((r) => body.appendChild(r));
    });
  });
  root.querySelectorAll('[data-csv]').forEach((b) => b.onclick = () => {
    const t = document.getElementById(b.dataset.csv); if (!t) return;
    const rows = [...t.querySelectorAll('thead tr:last-child, tbody tr')].map((r) => [...r.children].map((c) => '"' + c.textContent.replace(/\s+[RDEA]$/, '').trim().replace(/"/g, '""') + '"').join(','));
    download(rows.join('\n'), 'promcap_eu_' + b.dataset.csv + '.csv', 'text/csv');
  });
  root.querySelectorAll('[data-png]').forEach((b) => b.onclick = () => { const ch = CH[b.dataset.png]; if (!ch) return; const a = document.createElement('a'); a.href = ch.toBase64Image('image/png', 1); a.download = 'promcap_eu_' + b.dataset.png + '.png'; a.click(); });
}
function download(text, name, type) { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { alertBox(text); } }
function alertBox(text) { const w = document.createElement('div'); w.id = 'xmodal'; w.className = 'on'; w.innerHTML = '<div class="box"><p>Copy the data below:</p><textarea>' + esc(text) + '</textarea><div class="row"><button class="btn">Close</button></div></div>'; document.body.appendChild(w); w.querySelector('button').onclick = () => w.remove(); }
const findings = (items) => '<ol class="find">' + items.map((f) => '<li><b>' + f[0] + '</b> ' + f[1] + '</li>').join('') + '</ol>';
// =====================================================================  prices: embedded history (Yahoo) + live top-up (Alpha Vantage)
const Q = DATA.quartr, X = DATA.extra, CONS = DATA.cons, LOGO = DATA.logo;
const qsrc = (u, t) => lnk(u, t + ' (Quartr)');
const PXD = (() => { const out = []; let t = Date.parse(DATA.px.start + 'T00:00:00Z'); DATA.px.dd.forEach((d) => { t += d * 864e5; out.push(new Date(t).toISOString().slice(0, 10)); }); return out; })();
const SM = {
  SHUR: { y: 'SHUR.BR', av: 'SHUR.BRU', name: 'Shurgard', cur: 'EUR', color: C.r9 },
  SAFE: { y: 'SAFE.L', av: 'SAFE.LON', name: 'Safestore', cur: 'GBp', color: C.b9 },
  BYG: { y: 'BYG.L', av: 'BYG.LON', name: 'Big Yellow', cur: 'GBp', color: '#d9a400' },
  IPRP: { y: 'IPRP.AS', name: 'iShares European Property ETF', cur: 'EUR', color: '#7f97a6', bench: 1 },
  STOXX: { y: '^STOXX', name: 'STOXX Europe 600', cur: 'EUR', color: '#9aa5ac', bench: 1 },
  FTMC: { y: '^FTMC', name: 'FTSE 250', cur: 'GBP', color: '#b7a58c', bench: 1 },
  SSS: { y: 'SSS.JO', name: 'Stor-Age (ZA/UK)', cur: 'ZAc', color: '#a61e4d', bench: 1 },
  CITY: { y: 'CITYVA.HE', name: 'Cityvarasto (FI)', cur: 'EUR', color: '#5c7cfa', bench: 1 },
  SRE: { y: 'SRE.L', name: 'Sirius Real Estate', cur: 'GBp', color: '#0b7285', bench: 1 },
  REN: { y: 'REN.MC', name: 'Renta Corporación', cur: 'EUR', color: '#e8590c', bench: 1 },
  MONT: { y: 'MONT.BR', name: 'Montea', cur: 'EUR', color: '#7048e8', bench: 1 },
  WDP: { y: 'WDP.BR', name: 'WDP', cur: 'EUR', color: '#2f9e44', bench: 1 },
  SGRO: { y: 'SGRO.L', name: 'SEGRO', cur: 'GBp', color: '#868e96', bench: 1 }
};
const Y2K = Object.fromEntries(Object.entries(SM).map(([k, v]) => [v.y, k]));
const SER = {}; Object.keys(SM).concat(['FX']).forEach((k) => { const a = DATA.px.s[k === 'FX' ? 'GBPEUR=X' : SM[k].y]; SER[k] = PXD.map((d, i) => [d, a[i]]).filter((x) => x[1] != null); });
const lastOf = (k) => SER[k][SER[k].length - 1];
const valAt = (k, d) => { const s = SER[k]; let lo = 0, hi = s.length - 1, r = null; while (lo <= hi) { const m = (lo + hi) >> 1; if (s[m][0] <= d) { r = s[m][1]; lo = m + 1; } else hi = m - 1; } return r; };
const shiftD = (d, days) => new Date(Date.parse(d + 'T12:00:00Z') - days * 864e5).toISOString().slice(0, 10);
const PERIODS = { '1M': 30, '3M': 91, '6M': 182, 'YTD': 'ytd', '1Y': 365, '3Y': 1095, '5Y': 1830 };
const startFor = (p, end) => PERIODS[p] === 'ytd' ? (end.slice(0, 4) - 1) + '-12-31' : shiftD(end, PERIODS[p]);
function retOver(k, p) { const e = lastOf(k), st = startFor(p, e[0]); const b = st < SER[k][0][0] ? (p === '5Y' ? SER[k][0][1] : null) : valAt(k, st); return b ? e[1] / b - 1 : null; }
function dayChg(k) { const s = SER[k]; const n = s.length; return n > 1 ? [s[n - 1][1] / s[n - 2][1] - 1, s[n - 2][1]] : [null, null]; }
function vol1y(k) { const s = SER[k], e = lastOf(k)[0], st = shiftD(e, 365); const v = s.filter((x) => x[0] >= st).map((x) => x[1]); const r = v.slice(1).map((x, i) => Math.log(x / v[i])); const m = r.reduce((a, b) => a + b, 0) / r.length; return Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / (r.length - 1)) * Math.sqrt(252); }
function mdd1y(k) { const s = SER[k], st = shiftD(lastOf(k)[0], 365); let pk = -1, dd = 0; s.filter((x) => x[0] >= st).forEach((x) => { pk = Math.max(pk, x[1]); dd = Math.min(dd, x[1] / pk - 1); }); return dd; }
function hiLo52(k) { const s = SER[k], st = shiftD(lastOf(k)[0], 365), v = s.filter((x) => x[0] >= st).map((x) => x[1]); return [Math.min(...v), Math.max(...v)]; }
const FXN = () => lastOf('FX')[1];
function derive(k) {
  const c = CO[k], unit = c.cur === 'EUR' ? 1 : 0.01;
  c.mcap = c.px * unit * c.shares; c.ev = c.mcap + c.nd; c.pnta = c.px / c.nta; c.pe = c.px / c.eps; c.yld = c.dps / c.px;
  c.ebitda_y = c.ebitda ? c.ebitda / c.ev : null; c.noi_y = c.noi ? c.noi / c.ev : null; c.mcap_eur = c.mcap * (c.cur === 'EUR' ? 1 : FXN());
  const hl = hiLo52(k); c.lo52 = hl[0]; c.hi52 = hl[1];
}
const LIVE = { status: 'Close ' + dmy(DATA.px.asof) + ' (Yahoo snapshot)', src: 'snapshot' };
const AVK = '__AV_KEY__';
async function liveUpdate() {
  if (!AVK || AVK.indexOf('__') === 0 || typeof fetch === 'undefined') return;
  let got = 0, fresh = 0;
  for (const k of KEYS) {
    const sym = SM[k].av, ck = 'pc_av2_' + sym;
    let cache = null; try { cache = JSON.parse(store.get(ck) || 'null'); } catch (e) {}
    if (!cache || Date.now() - cache.t > 6 * 3600e3) {
      try {
        const j = await (await fetch('https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=' + sym + '&apikey=' + AVK)).json();
        const ts = j['Time Series (Daily)'];
        if (ts) { cache = { t: Date.now(), rows: Object.keys(ts).sort().map((d) => [d, +ts[d]['4. close']]) }; store.set(ck, JSON.stringify(cache)); fresh++; }
      } catch (e) {}
      await new Promise((r) => setTimeout(r, 1300));
    }
    if (cache && cache.rows) {
      const last = lastOf(k)[0];
      cache.rows.filter((r) => r[0] > last).forEach((r) => SER[k].push(r));
      const L0 = lastOf(k); CO[k].px = L0[1]; CO[k].px_date = L0[0]; derive(k); got++;
    }
  }
  if (got) { LIVE.src = 'live'; LIVE.status = 'Close ' + dmy(lastOf('SHUR')[0]) + ' · updated from Alpha Vantage' + (fresh ? ' just now' : ' (cached < 6h)'); }
  qbar(); strip();
  if (state.tab !== 'map') { const y = window.scrollY; renderDoc(state.tab); window.scrollTo(0, y); }
}

// ---------------------------------------------------------------- visual helpers
const logoChip = (k, size) => { const L0 = LOGO[k], h = size || 26;
  if (!L0.img) return '<span class="lchip txt" style="background:' + L0.bg + ';height:' + h + 'px;font-size:' + Math.round(h * 0.46) + 'px">BIG YELLOW</span>';
  return '<span class="lchip" style="background:' + L0.bg + ';height:' + h + 'px" data-fb="' + esc(CO[k].short) + '"><img src="' + esc(L0.img) + '" alt="' + esc(CO[k].short) + '" style="height:' + Math.round(h * 0.62) + 'px" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span>'; };
const fav = (k) => '<img class="fav" src="' + esc(LOGO[k].fav) + '" alt="" onerror="this.style.display=\'none\'">';
const arrow = (v, d = 1, pp) => v == null ? '<span class="chg">—</span>' : '<span class="chg ' + (v > 0 ? 'up' : v < 0 ? 'dn' : '') + '">' + (v > 0 ? '▲' : v < 0 ? '▼' : '■') + ' ' + (pp ? Math.abs(v * 100).toFixed(d) + 'pp' : Math.abs(v * 100).toFixed(d) + '%') + '</span>';
const heatCell = (v, lo, hi) => { if (v == null) return ''; const t = Math.max(-1, Math.min(1, v >= 0 ? v / hi : v / lo)); return 'background:' + (t >= 0 ? 'rgba(' + (window.__UPRGB || '31,138,76') + ',' + (0.08 + t * 0.32).toFixed(2) + ')' : 'rgba(196,31,20,' + (0.08 - t * 0.32).toFixed(2) + ')'); };
function spark(k, days, w = 90, h = 26) {
  const e = lastOf(k)[0], st = shiftD(e, days), v = SER[k].filter((x) => x[0] >= st).map((x) => x[1]); if (v.length < 2) return '';
  const lo = Math.min(...v), hi = Math.max(...v), sx = w / (v.length - 1), sy = hi > lo ? h / (hi - lo) : 0;
  const pts = v.map((y, i) => (i * sx).toFixed(1) + ',' + (h - (y - lo) * sy).toFixed(1)).join(' ');
  return '<svg class="spark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><polyline fill="none" stroke="' + (v[v.length - 1] >= v[0] ? '#1f8a4c' : '#c41f14') + '" stroke-width="1.5" points="' + pts + '"/></svg>';
}
const pxFmt = (k, v) => v == null ? '—' : (CO[k].cur === 'EUR' ? '€' + fmt(v, 2) : fmt(v, 1).replace(/\.0$/, '') + 'p');
function rangeBar(lo, hi, cur, marks) {
  const span = hi - lo || 1, pos = (v) => Math.max(0, Math.min(100, (v - lo) / span * 100));
  return '<div class="rbar"><div class="rtrack"></div>' + (marks || []).map((m) => '<i class="rmk" style="left:' + pos(m[0]) + '%;background:' + m[2] + '" title="' + esc(m[1]) + '"></i>').join('') + '<b class="rcur" style="left:' + pos(cur) + '%"></b></div>';
}
function ratingBar(r) { const n = r.reduce((a, b) => a + b, 0) || 1, col = ['#0f6b3a', '#4caf72', '#c8c8c8', '#e3837b', '#a3140b'], lab = ['Strong buy', 'Buy', 'Hold', 'Sell', 'Strong sell'];
  return '<div class="ratebar">' + r.map((v, i) => v ? '<i style="width:' + (v / n * 100) + '%;background:' + col[i] + '" title="' + lab[i] + ': ' + v + '">' + v + '</i>' : '').join('') + '</div><div class="note" style="margin:2px 0 0">' + r.map((v, i) => lab[i] + ' ' + v).join(' · ') + '</div>'; }

// ---------------------------------------------------------------- quote bar (every tab)
function qbar() {
  const el = document.getElementById('qbar'); if (!el) return;
  el.innerHTML = KEYS.map((k) => { const dc = dayChg(k)[0], c = CO[k], up = c.tMean;
    return '<button class="qi" data-go="' + k + '">' + fav(k) + '<span class="qn">' + esc(c.short) + '<small>' + esc(c.tk) + '</small></span><span class="qp">' + pxFmt(k, c.px) + arrow(dc) + '</span>' + spark(k, 30) + '<span class="qm">P/NTA <b>' + x1(c.pnta, 2) + '</b><br>Target ' + arrow(CONS[k].tMean / c.px - 1, 0) + '</span></button>'; }).join('') +
    '<span class="qs"><span class="dot ' + (LIVE.src === 'live' ? 'on' : '') + '"></span>' + esc(LIVE.status) + '</span>';
  el.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => showTab(b.dataset.go));
}

// ---------------------------------------------------------------- interactive price chart (profiles and comps)
const PC = {};
function priceChart(id, opt) {
  const P = PC[id] = Object.assign({ period: '1Y', mode: 'rebase', cur: 'local', on: new Set(opt.on || ['SHUR', 'SAFE', 'BYG', 'IPRP']) }, PC[id] || {});
  const keys = opt.keys, box = document.getElementById(id + '_w'); if (!box) return;
  const draw = () => {
    if (P.period === '1D') { if (keys.some((k) => INTRA[k])) return intraChart(id, keys, P, box); P.period = '1Y'; }
    const end = KEYS.map((k) => lastOf(k)[0]).sort().pop(), st0 = startFor(P.period, end), st1 = st0 < PXD[0] ? PXD[0] : st0;
    // start from the last close on or before the start date, so the returns match the returns tables
    const st = keys.flatMap((k) => { const p = SER[k].filter((x) => x[0] <= st1); return p.length ? [p[p.length - 1][0]] : []; }).sort().pop() || st1;
    const dates = [...new Set(keys.flatMap((k) => SER[k].filter((x) => x[0] >= st).map((x) => x[0])))].sort();
    const conv = (k, d, v) => { if (P.cur !== 'EUR' || v == null) return v; const m = SM[k].cur; return m === 'GBp' ? v / 100 * valAt('FX', d) : m === 'GBP' ? v * valAt('FX', d) : v; };
    const single = keys.length === 1 || P.mode === 'price';
    const ds = keys.map((k) => { const base = conv(k, dates[0], valAt(k, dates[0]));
      return { label: SM[k].name, data: dates.map((d) => { const v = conv(k, d, valAt(k, d)); return v == null ? null : single ? +v.toFixed(2) : +(v / base * 100).toFixed(2); }), borderColor: SM[k].color, backgroundColor: SM[k].color, borderWidth: SM[k].bench ? 1.5 : 2.4, borderDash: SM[k].bench ? [4, 3] : [], pointRadius: 0, hidden: !P.on.has(k), _k: k }; });
    if (opt.extra) opt.extra(dates, ds, single);
    // y-axis fits the prices; a reference line (NTA, target) is only drawn if it sits within 15% of the price range, otherwise it is named at the chart edge
    let yMin, yMax; const off = [];
    if (single) {
      const pv = ds.filter((d) => d._k && !d.hidden).flatMap((d) => d.data).filter((v) => v != null);
      if (pv.length) {
        let lo = Math.min(...pv), hi = Math.max(...pv);
        ds.filter((d) => !d._k).forEach((d) => { const v = d.data.find((x) => x != null); if (v == null) return; if (v <= hi * 1.15 && v >= lo * 0.85) { lo = Math.min(lo, v); hi = Math.max(hi, v); } else { off.push([d.label, v, v > hi ? 'up' : 'down', d.borderColor]); d.hidden = true; } });
        const pad = Math.max((hi - lo) * 0.06, hi * 0.01), raw = (hi - lo + 2 * pad) / 6, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw);
        yMin = Math.floor((lo - pad) / step) * step; yMax = Math.ceil((hi + pad) / step) * step;
      }
    }
    const offPlug = { id: 'offref', afterDraw: (ch) => { if (!off.length) return; const g = ch.ctx, a = ch.chartArea; g.save(); g.font = '12px ' + (Chart.defaults.font.family || 'sans-serif'); g.textAlign = 'right';
      off.forEach(([lab, v, dir], i) => { const t = (dir === 'up' ? '▲ ' : '▼ ') + lab + ' ' + fmt(v, v < 100 ? 2 : 0) + (dir === 'up' ? ' (above chart)' : ' (below chart)'); g.fillStyle = window.__DARK ? '#a0b1bb' : '#5b6770'; g.fillText(t, a.right - 6, dir === 'up' ? a.top + 14 + i * 16 : a.bottom - 8 - i * 16); }); g.restore(); } };
    if (CH[id]) CH[id].destroy();
    if (!HAS_CHART) return;
    CH[id] = new Chart(document.getElementById(id), { type: 'line', plugins: [offPlug], data: { labels: dates, datasets: ds }, options: { animation: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false },
      tooltip: { callbacks: { title: (it) => dmy(it[0].label), label: (c) => c.dataset.label + ': ' + (single ? (c.dataset._k && SM[c.dataset._k] ? (P.cur === 'EUR' ? '€' + fmt(c.raw, 2) : c.dataset._k === 'SHUR' ? '€' + fmt(c.raw, 2) : fmt(c.raw, 1) + (SM[c.dataset._k].cur === 'GBp' ? 'p' : '')) : fmt(c.raw, 1)) : fmt(c.raw, 1) + ' (' + (c.raw >= 100 ? '+' : '') + (c.raw - 100).toFixed(1) + '%)') } } },
      scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 8, autoSkip: true, maxRotation: 0, callback: function (v) { const d = this.getLabelForValue(v); return P.period === '3Y' || P.period === '5Y' ? mmmyy(d) : dmy(d).replace(/ 20\d\d$/, ''); } } },
        y: { min: yMin, max: yMax, grace: 0, grid: { color: (c) => !single && c.tick && c.tick.value === 100 ? C.zero : C.grid }, ticks: { callback: (v) => single ? fmt(v, v < 100 ? 2 : 0) : fmt(v) } } } } });
    box.querySelectorAll('.pp').forEach((b) => b.classList.toggle('on', b.dataset.p === P.period));
    box.querySelectorAll('.chip[data-k]').forEach((b) => { const k = b.dataset.k, r = (() => { const v = dates.map((d) => valAt(k, d)); const a = conv(k, dates[0], v[0]), z = conv(k, dates[dates.length - 1], v[v.length - 1]); return a && z ? z / a - 1 : null; })(); b.classList.toggle('off', !P.on.has(k)); const s = b.querySelector('.r'); if (s) s.innerHTML = arrow(r); });
  };
  box.innerHTML = '<div class="pctl"><span class="seg">' + (keys.some((k) => INTRA[k]) ? '<button class="pp" data-p="1D">1D</button>' : '') + Object.keys(PERIODS).map((p) => '<button class="pp" data-p="' + p + '">' + p + '</button>').join('') + '</span>' +
    (keys.length > 1 ? '<span class="seg"><button class="md" data-m="rebase">Rebased = 100</button><button class="md" data-m="price">Price</button></span><span class="seg"><button class="cu" data-c="local">Local ccy</button><button class="cu" data-c="EUR">All in EUR</button></span>' : '') + '</div>' +
    (keys.length > 1 ? '<div class="chips">' + keys.map((k) => '<button class="chip" data-k="' + k + '"><i style="background:' + SM[k].color + (SM[k].bench ? ';opacity:.7' : '') + '"></i>' + (KEYS.includes(k) ? fav(k) : '') + esc(SM[k].name) + ' <span class="r"></span></button>').join('') + '<span class="note">Click to add or remove a line</span></div>' : '') +
    '<div class="chart tall"><canvas id="' + id + '"></canvas></div>';
  box.querySelectorAll('.pp').forEach((b) => b.onclick = () => { P.period = b.dataset.p; draw(); });
  const segSync = () => { box.querySelectorAll('.md').forEach((b) => b.classList.toggle('on', b.dataset.m === P.mode)); box.querySelectorAll('.cu').forEach((b) => b.classList.toggle('on', b.dataset.c === P.cur)); };
  box.querySelectorAll('.md').forEach((b) => b.onclick = () => { P.mode = b.dataset.m; segSync(); draw(); });
  box.querySelectorAll('.cu').forEach((b) => b.onclick = () => { P.cur = b.dataset.c; segSync(); draw(); });
  box.querySelectorAll('.chip[data-k]').forEach((b) => b.onclick = () => { const k = b.dataset.k; P.on.has(k) ? P.on.delete(k) : P.on.add(k); draw(); });
  segSync(); draw();
}

// =====================================================================  views
function renderDoc(id) {
  const d = document.getElementById('doc');
  if (PMAP) { PMAP.remove(); PMAP = null; }
  if (KEYS.includes(id)) viewProfile(d, id);
  else ({ cov: viewCov, peers: viewPeers, comps: viewComps, land: viewPlayers, macro: viewMacro, live: viewLive, sources: viewSources })[id](d);
  decorate(d);
}
let PMAP = null;
function viewProfile(d, k) {
  const c = CO[k], cs = CONS[k], dc = dayChg(k), dec = k === 'SHUR' ? 2 : 0, gov = k === 'SHUR' ? DATA.macro.bund : DATA.macro.gilt;
  const upTgt = cs.tMean / c.px - 1, fpe = c.px / cs.eps0[0], epsG = cs.eps1[0] / cs.eps0[0] - 1, rev0 = cs.eps0[0] / cs.eps0[4] - 1, rev1 = cs.eps1[0] / cs.eps1[4] - 1;
  const peers = KEYS.filter((x) => x !== k), pavg = (f) => peers.reduce((a, x) => a + f(CO[x]), 0) / peers.length;
  const ups = DATA.upcoming.filter((u) => u[1] === k && u[0] >= DATA.today), next = ups[0];
  const news = DATA.news.filter((n) => n[1] === k);
  const docs = { SHUR: [['Q3-26 results', Q.SHUR_Q3], ['H1-26 interim report', Q.SHUR_H1], ['2025 annual report', Q.SHUR_FY25], ['All documents', Q.SHUR_CO]], SAFE: [['Q4-26 trading update', Q.SAFE_Q4], ['H1-26 interim report', Q.SAFE_H1], ['Investor Day Oct-26', Q.SAFE_ID], ['All documents', Q.SAFE_CO]], BYG: [['H1 FY27 interim report', Q.BYG_H1], ['FY26 annual report', Q.BYG_FY26], ['All documents', Q.BYG_CO]] }[k];
  const vrow = (lbl, v, peer, better, f, tag) => '<tr><td>' + lbl + (tag ? pv(tag) : '') + '</td><td class="num"><b>' + f(v) + '</b></td><td class="num">' + (peer == null ? '—' : f(peer)) + '</td><td class="num">' + (peer == null || v == null ? '' : '<span class="chg ' + ((better === 'lo' ? v < peer : v > peer) ? 'up' : 'dn') + '">' + ((better === 'lo' ? v < peer : v > peer) ? '● better' : '● worse') + '</span>') + '</td></tr>';
  const tiles = [
    [sgn(c.lfl), c.lfl_lbl, c.lfl >= 0.02 ? 'up' : c.lfl >= 0 ? '' : 'dn'],
    [pct(c.occ), c.occ_lbl, ''],
    [sgn(c.rentg), c.rentg_lbl, c.rentg >= 0 ? 'up' : 'dn'],
    [x1(c.pnta, 2), 'Price / EPRA NTA (' + money(k, c.nta, k === 'SHUR' ? 1 : 0) + ', ' + mmmyy(c.nta_date) + ')', c.pnta < 0.6 ? 'dn' : ''],
    [pct(c.yld), 'Dividend yield (' + (k === 'SHUR' ? '€' + c.dps : c.dps + 'p') + ')', ''],
    [pct(c.ltv), 'Loan-to-value · ND/EBITDA ' + x1(c.ndebitda), c.ltv > 0.27 ? 'dn' : 'up']];
  d.innerHTML = subnav(k) + '<div class="phead"><div class="pl">' + logoChip(k, 40) + '<div><h2 style="margin:0">' + esc(c.name) + '</h2><div class="kick" style="margin:4px 0 0">' + esc(c.tk) + ' · ' + esc(c.exch) + ' · ' + esc(c.countries) + '</div><p class="pdesc">' + esc(DATA.desc[k]) + '</p></div></div>' +
      '<div class="pq"><div class="big">' + pxFmt(k, c.px) + ' ' + arrow(dc[0], 2) + '</div><div class="note" style="margin:0">' + esc(LIVE.status) + '</div></div>' +
      '<div class="pr"><div class="cap" style="margin:0 0 4px">52-week range</div>' + rangeBar(c.lo52, c.hi52, c.px, [[c.nta > c.hi52 ? c.hi52 : c.nta, 'NTA', C.r3]]) + '<div class="rlab"><span>' + pxFmt(k, c.lo52) + '</span><span>' + pxFmt(k, c.hi52) + '</span></div></div>' +
      '<div class="pr"><div class="cap" style="margin:0 0 4px">Analyst targets (' + cs.nA + ', Yahoo)</div>' + rangeBar(Math.min(cs.tLo, c.px), Math.max(cs.tHi, c.px), c.px, [[cs.tMean, 'Mean target', '#1f8a4c']]) + '<div class="rlab"><span>' + pxFmt(k, cs.tLo) + '</span><span>Mean ' + pxFmt(k, cs.tMean) + ' ' + arrow(upTgt, 0) + '</span><span>' + pxFmt(k, cs.tHi) + '</span></div></div>' +
      (next ? '<div class="pn"><div class="cap" style="margin:0 0 2px">Next event</div><b>' + dmy(next[0]) + '</b> · in ' + (-ageD(next[0])) + ' days<br><span class="note">' + esc(next[2]) + '</span></div>' : '') + '</div>' +
    '<div class="tiles six">' + tiles.map((t) => '<div class="tile ' + t[2] + '"><div class="v">' + t[0] + '</div><div class="l">' + esc(t[1]) + '</div></div>').join('') + '</div>' +
    '<div class="grid2 wide"><div class="chartcell"><div class="cap">1. Share price</div><div id="pp' + k + '_w"></div><div class="src">Yahoo Finance history (weekly before Dec-25, daily after), topped up daily from Alpha Vantage. Dashed: EPRA NTA per share (' + mmmyy(c.nta_date) + '); dotted: mean analyst target.</div></div>' +
      '<div class="chartcell"><div class="cap">2. Returns</div>' + tblX([{ h: 'Period', f: (p) => p }, { hh: esc(c.short), html: 1, num: 1, f: (p) => { const r = retOver(k, p); return '<span style="' + heatCell(r, 0.3, 0.3) + ';padding:2px 6px">' + sgn(r) + '</span>'; } }, { hh: 'European property ETF', html: 1, num: 1, f: (p) => sgn(retOver('IPRP', p)) }, { hh: 'Relative', html: 1, num: 1, f: (p) => { const a = retOver(k, p), b = retOver('IPRP', p); return a == null || b == null ? '—' : arrow((1 + a) / (1 + b) - 1); } }], Object.keys(PERIODS), null, 'tR' + k) +
      '<table class="t" style="margin-top:8px"><tbody>' + row('Volatility, 1 year (annualised)', pct(vol1y(k)), 'D') + row('Max drawdown, 1 year', pct(mdd1y(k)), 'D') + row('Distance from 52-week high', sgn(c.px / c.hi52 - 1), 'D') + row('50-day / 200-day average', pxFmt(k, cs.ma50) + ' / ' + pxFmt(k, cs.ma200), 'R') + row('Beta (Yahoo)', fmt(cs.beta, 2), 'R') + row('Institutions / insiders', pct(cs.inst, 0) + ' / ' + pct(cs.ins, 0) + (k === 'SHUR' ? ' (Public Storage ~35%)' : ''), 'R') + '</tbody></table></div></div>' +
    '<div class="grid2"><div><div class="cap">3. Valuation vs peers</div><table class="t"><thead><tr><th>Metric</th><th class="num">' + esc(c.short) + '</th><th class="num">Peer average</th><th class="num">vs peers</th></tr></thead><tbody>' +
      vrow('Price / EPRA NTA', c.pnta, pavg((x) => x.pnta), 'lo', (v) => x1(v, 2), 'D') + vrow('P/E, EPRA (current year)', c.pe, pavg((x) => x.pe), 'lo', (v) => x1(v), 'D') + vrow('P/E, consensus ' + cs.fy0, fpe, peers.reduce((a, x) => a + CO[x].px / CONS[x].eps0[0], 0) / 2, 'lo', (v) => x1(v), 'D') + vrow('Dividend yield', c.yld, pavg((x) => x.yld), 'hi', (v) => pct(v), 'D') +
      vrow('Implied property yield (NOI or EBITDA ÷ EV)', c.noi_y || c.ebitda_y, pavg((x) => x.noi_y || x.ebitda_y), 'hi', (v) => pct(v), 'D') + vrow('Loan-to-value', c.ltv, pavg((x) => x.ltv), 'lo', (v) => pct(v), 'R') + vrow('Net debt / EBITDA', c.ndebitda, pavg((x) => x.ndebitda), 'lo', (v) => x1(v), 'R') + vrow('Target upside (mean)', upTgt, peers.reduce((a, x) => a + CONS[x].tMean / CO[x].px - 1, 0) / 2, 'hi', (v) => sgn(v), 'D') + '</tbody></table>' +
      '<table class="t" style="margin-top:8px"><tbody>' + row('Market cap / EV', locM(k, c.mcap) + ' / ' + locM(k, c.ev), 'D') + row('Property value', locM(k, c.prop), 'R') + row('Valuer exit cap rate vs 10-year ' + (k === 'SHUR' ? 'Bund' : 'gilt'), c.cap ? pct(c.cap) + ' vs ' + gov.toFixed(2) + '% (spread ' + (c.cap * 100 - gov).toFixed(2) + 'pp)' : 'due 14 Jan 2027 (5.5% assumed)', c.cap ? 'R' : 'A') +
      row('NTA change if cap rate +25bp / +50bp / +100bp', sgn(ntaShock(k, 0.0025)) + ' / ' + sgn(ntaShock(k, 0.005)) + ' / ' + sgn(ntaShock(k, 0.01)), 'D') + '</tbody></table></div>' +
      '<div><div class="cap">4. Consensus (Yahoo, ' + cs.nA + ' analysts)</div>' + ratingBar(cs.rec) +
      '<table class="t" style="margin-top:8px"><thead><tr><th>EPS estimate</th><th class="num">Mean</th><th class="num">Range</th><th class="num">Analysts</th><th class="num">90-day revision</th></tr></thead><tbody>' +
      [[cs.fy0, cs.eps0, rev0], [cs.fy1, cs.eps1, rev1]].map((r) => '<tr><td>' + esc(r[0]) + '</td><td class="num"><b>' + (k === 'SHUR' ? '€' + r[1][0].toFixed(2) : r[1][0].toFixed(1) + 'p') + '</b></td><td class="num">' + (k === 'SHUR' ? r[1][1].toFixed(2) + '–' + r[1][2].toFixed(2) : r[1][1].toFixed(1) + '–' + r[1][2].toFixed(1)) + '</td><td class="num">' + r[1][3] + '</td><td class="num">' + arrow(r[2]) + '</td></tr>').join('') + '</tbody></table>' +
      '<table class="t" style="margin-top:8px"><tbody>' + row('EPS growth, next year (consensus)', sgn(epsG), 'D') + row('Revenue, ' + cs.fy0 + ' / ' + cs.fy1, (k === 'SHUR' ? '€' : '£') + fmt(cs.rev0, 0) + 'm / ' + fmt(cs.rev1, 0) + 'm', 'R') + row('Target mean / median', pxFmt(k, cs.tMean) + ' / ' + pxFmt(k, cs.tMed), 'R') + row('Company guidance', esc(c.guide), 'R') + '</tbody></table>' +
      '<p class="src">Yahoo Finance consensus, 20 Dec 2026 (contributing brokers only; not FactSet). Revision = change in the mean estimate over 90 days.</p></div></div>' +
    opsBlock(k) +
    '<div class="grid2"><div class="chartcell"><div class="cap">Store footprint (' + fmt(ST.filter((r) => SG[r.g].listed === k).length) + ' mapped)</div><div id="pmap" class="pmap"></div><div class="src">Click a store to open it on the Market Map.</div></div>' +
      '<div>' + chartBox('cDiv' + k, 'Dividends paid per share, by calendar year', 'Yahoo Finance dividend history (ex-dates).') + '</div></div>' +
    '<div class="grid2"><div><div class="cap">News</div><div class="feed">' + (news.length ? news.map((n) => '<div class="it"><div class="d">' + dmy(n[0]) + '</div><div class="h">' + lnk(n[3], n[2]) + '</div></div>').join('') : '<p class="note">No company news logged.</p>') + '</div></div>' +
      '<div><div class="cap">Calendar</div><div class="feed">' + (ups.length ? ups.map((u) => '<div class="it"><div class="d">' + dmy(u[0]) + ' · in ' + (-ageD(u[0])) + ' days' + pv(u[3]) + '</div><div class="h">' + esc(u[2]) + '</div></div>').join('') : '') + '<div class="it"><div class="d">Ex-dividend (last)</div><div class="h">' + dmy(cs.exDiv) + '</div></div></div>' +
      '<div class="cap">Primary documents</div>' + docList(k) + '<p class="note">More: ' + docs.map((x) => lnk(x[1], x[0] + ' (Quartr)')).join(' · ') + ' · ' + lnk(LOGO[k].site, 'Investor relations site') + '</p></div></div>';
  priceChart('pp' + k, { keys: [k], extra: (dates, ds) => { ds.push({ label: 'EPRA NTA', data: dates.map(() => c.nta), borderColor: C.r3, borderDash: [6, 4], borderWidth: 1.5, pointRadius: 0 }); ds.push({ label: 'Mean target', data: dates.map(() => cs.tMean), borderColor: '#1f8a4c', borderDash: [2, 3], borderWidth: 1.5, pointRadius: 0 }); } });
  const dv = {}; (DATA.px.divs[SM[k].y] || []).forEach((x) => { const y = x[0].slice(0, 4); dv[y] = (dv[y] || 0) + x[1]; });
  const yrs = Object.keys(dv).sort();
  vchart('cDiv' + k, 'bar', yrs, [bar(k === 'SHUR' ? '€ per share' : 'pence per share', yrs.map((y) => +dv[y].toFixed(2)), OP_COL(k))], { legend: false, dp: k === 'SHUR' ? 2 : 1 });
  opsCharts(k);
  setTimeout(() => {
    const el = document.getElementById('pmap'); if (!el || PMAP || !document.getElementById('doc').contains(el)) return;
    PMAP = L.map(el, { zoomControl: true, attributionControl: false, scrollWheelZoom: false });
    esri(window.__DARK ? 'Canvas/World_Dark_Gray_Base' : 'Canvas/World_Light_Gray_Base', 16).addTo(PMAP);
    const pts = ST.filter((r) => SG[r.g].listed === k);
    pts.forEach((r) => L.circleMarker([r.lat, r.lon], { radius: 3.5, weight: 0.6, color: '#fff', fillColor: SG[r.g].color, fillOpacity: 0.95 }).bindTooltip(esc((BRAND[r.b] || r.b) + ' · ' + (r.city || r.cc)), { className: 'tt' }).on('click', () => { showTab('map', () => { map.setView([r.lat, r.lon], 16); openStore(r); }); }).addTo(PMAP));
    if (pts.length) PMAP.fitBounds(L.latLngBounds(pts.map((r) => [r.lat, r.lon])).pad(0.08));
  }, 40);
}
function opsBlock(k) {
  if (k === 'SHUR') { const SH = DATA.foot.SHUR, cty = Object.keys(SH).sort((a, b) => SH[b].rev - SH[a].rev);
    return '<div class="cap">5. Operations by country, Q3-26 (CER)</div>' + tblX([{ h: 'Country', f: (i) => COUNTRY[i].name }, { hh: 'Revenue €m' + pv('R'), num: 1, f: (i) => fmt(SH[i].rev, 1) }, { hh: 'All-store growth', num: 1, heat: 'hi', f: (i) => sgn(SH[i].g) }, { hh: 'LFL growth', num: 1, heat: 'hi', f: (i) => sgn(SH[i].lfl) }, { hh: 'Same-store growth', num: 1, heat: 'hi', f: (i) => sgn(SH[i].ss_g) }, { hh: 'Same-store occupancy', num: 1, heat: 'hi', f: (i) => pct(SH[i].ss_occ) }, { hh: 'Occ. change y/y', html: 1, num: 1, f: (i) => arrow(SH[i].occ_chg, 1, true) }, { hh: 'In-place rent €/sq m', num: 1, f: (i) => fmt(SH[i].rent, 1) }, { hh: 'Rent change', html: 1, num: 1, f: (i) => arrow(SH[i].rent_g) }], cty, null, 'tShur') +
      '<p class="src">' + qsrc(Q.SHUR_Q3_cty, 'Shurgard Q3-26 country table') + '. Group same-store occupancy 89.8% (+0.7pp), in-place rent €289.2 (+0.7% CER); 63 non-same stores at 67.6% occupancy.</p>' +
      '<div class="grid2">' + chartBox('cShT', 'Revenue growth, 2026 (%, CER)', qsrc(Q.SHUR_Q3, 'Shurgard Q3-26')) + chartBox('cShC', 'Same-store growth, occupancy and rent change by country, Q3-26', qsrc(Q.SHUR_Q3_cty, 'Shurgard Q3-26')) + '</div>'; }
  if (k === 'SAFE') { const S = DATA.safe_mkt;
    return '<div class="cap">5. Operations by market, Q4-26 (Aug–Oct)</div>' + tblX([{ h: 'Market', f: (r) => r.m }, { h: 'Stores', num: 1, f: (r) => fmt(r.stores) }, { hh: 'LFL revenue growth', html: 1, num: 1, f: (r) => arrow(r.lfl) }, { hh: 'Closing occupancy', num: 1, f: (r) => pct(r.occ) }, { hh: 'LFL closing occupancy', num: 1, heat: 'hi', f: (r) => pct(r.occ_lfl) }, { hh: 'Average rate / sq ft', num: 1, f: (r) => r.rate }, { hh: 'Rate change', html: 1, num: 1, f: (r) => arrow(r.rate_g) }, { hh: 'RevPAF change', html: 1, num: 1, f: (r) => arrow(r.revpaf_g) }], S, null, 'tSafe') +
      '<p class="src">' + qsrc(Q.SAFE_Q4_p1, 'Safestore Q4-26 trading update') + '. FY26 revenue £246.2m (+4.5% CER), LFL +2.4%; MLA 9.69m sq ft; group closing occupancy 76.1% (78.1%).</p>' +
      '<div class="grid2">' + chartBox('cLfl1', 'LFL revenue growth by quarter (%, CER)', 'Safestore trading updates and interims.') + chartBox('cSaM', 'LFL revenue and RevPAF by market, Q4-26 (%)', qsrc(Q.SAFE_Q4, 'Safestore Q4-26')) + '</div>'; }
  const B = X.BYG;
  return '<div class="cap">5. Operations, H1 FY27 (to 30 Sep 2026)</div>' + tblX([{ h: 'Measure', f: (r) => r[0] }, { hh: 'Value' + pv('R'), num: 1, html: 1, f: (r) => r[1] }, { h: 'Note', f: (r) => r[2] }], [
    ['LFL store revenue, London', arrow(B.lfl_london), '75% of store revenue is London and commuter belt'], ['LFL store revenue, South East commuter', arrow(B.lfl_se), ''], ['LFL store revenue, regional', arrow(B.lfl_reg), 'Regional ahead of London'],
    ['Same-store (80) occupancy', pct(B.ss_occ), 'vs 79.4% a year earlier'], ['Lease-up stores (11) occupancy', pct(B.leaseup_occ), '+63,000 sq ft in six months'], ['Armadillo occupancy', pct(B.arm_occ), 'vs 76.4%; 10.7% of store revenue'],
    ['All-store closing occupancy', pct(B.all_occ), 'Diluted by three new London stores'], ['Store EBITDA, H1', '£' + B.store_ebitda_h1 + 'm', 'Margin ' + pct(B.margin_h1) + ' (71.1%)'], ['Revaluation, open stores', '−£' + Math.abs(B.reval) + 'm', 'Cap and discount rates out on higher gilts'],
    ['LFL occupancy gap y/y, mid-Nov', arrow(B.gap_dec, 1, true), 'From −0.3pp at 30 Sep']], null, 'tByg') +
    '<p class="src">' + qsrc(Q.BYG_H1_occ, 'Big Yellow H1 FY27 interim report') + '.</p><div class="grid2">' + chartBox('cLfl1', 'LFL store revenue growth by period (%)', 'Big Yellow interim and full-year results.') + chartBox('cBygR', 'LFL store revenue growth by region, H1 FY27 (%)', qsrc(Q.BYG_H1, 'Big Yellow H1 FY27')) + '</div>';
}
function opsCharts(k) {
  if (k === 'SHUR') { const SH = DATA.foot.SHUR, cty = Object.keys(SH).sort((a, b) => SH[b].rev - SH[a].rev), TR = X.SHUR.trend;
    vchart('cShT', 'bar', TR.map((t) => t[0]), [bar('All-store property revenue', TR.map((t) => +(t[1] * 100).toFixed(1)), C.r9), bar('Same-store property revenue', TR.map((t) => +(t[2] * 100).toFixed(1)), C.r3)], { yTitle: '%', dp: 1 });
    vchart('cShC', 'bar', cty.map((i) => COUNTRY[i].name), [bar('Same-store revenue growth (%)', cty.map((i) => +(SH[i].ss_g * 100).toFixed(1)), C.r9), bar('Occupancy change (pp)', cty.map((i) => +(SH[i].occ_chg * 100).toFixed(1)), C.b6), bar('Rent change (%)', cty.map((i) => +(SH[i].rent_g * 100).toFixed(1)), C.b3)], { yTitle: '% / pp', dp: 1 }); return; }
  const L0 = DATA.lfl.filter((x) => x[0] === k);
  vchart('cLfl1', 'bar', L0.map((x) => x[2]), [bar('LFL revenue growth', L0.map((x) => +(x[3] * 100).toFixed(1)), L0.map((x) => x[3] >= 0.02 ? OP_COL(k) : C.r3))], { legend: false, yTitle: '%', dp: 1 });
  if (k === 'SAFE') { const S = DATA.safe_mkt; vchart('cSaM', 'bar', S.map((r) => r.m.split(' (')[0]), [bar('LFL revenue growth (%)', S.map((r) => +(r.lfl * 100).toFixed(1)), C.b9), bar('RevPAF change (%)', S.map((r) => +(r.revpaf_g * 100).toFixed(1)), C.b3)], { yTitle: '%' }); }
  else { const B = X.BYG; vchart('cBygR', 'bar', ['London', 'South East commuter', 'Regional'], [bar('LFL store revenue growth', [B.lfl_london, B.lfl_se, B.lfl_reg].map((v) => +(v * 100).toFixed(1)), '#d9a400')], { legend: false, yTitle: '%', dp: 1 }); }
}
function viewComps(d) {
  const M = DATA.macro, gov = { SHUR: M.bund, SAFE: M.gilt, BYG: M.gilt };
  const perf = KEYS.concat(['IPRP', 'STOXX', 'FTMC']);
  d.innerHTML = T('Comps: price, valuation, operations and consensus side by side', 'Prices: close ' + dmy(lastOf('SHUR')[0]) + '. Sterling converts at £1 = €' + FXN().toFixed(4) + '. Click lines on and off; switch period, rebased or absolute, local currency or euro.', 'Comps') +
    '<div class="tiles">' + KEYS.map((k) => '<div class="tile clk" data-go="' + k + '"><div class="tl">' + logoChip(k, 24) + '</div><div class="v">' + pxFmt(k, CO[k].px) + ' ' + arrow(dayChg(k)[0]) + '</div><div class="l">P/NTA ' + x1(CO[k].pnta, 2) + ' · yield ' + pct(CO[k].yld) + ' · YTD ' + sgn(retOver(k, 'YTD')) + '</div>' + spark(k, 182, 220, 34) + '</div>').join('') + '</div>' +
    '<div class="chartcell"><div class="cap">1. Share price performance</div><div id="pcComps_w"></div><div class="src">Yahoo Finance (weekly before Dec-25, daily after) plus Alpha Vantage top-up for the three stocks. Benchmarks dashed: iShares European Property Yield ETF (IPRP, EUR), STOXX Europe 600, FTSE 250. Price only, dividends excluded.</div></div>' +
    '<div class="cap">2. Returns and risk</div>' +
    tblX([{ hh: 'Name', html: 1, f: (k) => (KEYS.includes(k) ? fav(k) : '<i class="sw" style="background:' + SM[k].color + '"></i>') + esc(SM[k].name) }].concat(['1M', '3M', 'YTD', '1Y', '3Y', '5Y'].map((p) => ({ hh: p, html: 1, num: 1, f: (k) => { const r = retOver(k, p); return '<span class="hc" style="' + heatCell(r, 0.4, 0.4) + '">' + sgn(r) + '</span>'; } }))).concat([{ hh: 'Volatility 1Y', num: 1, f: (k) => pct(vol1y(k)) }, { hh: 'Max drawdown 1Y', num: 1, f: (k) => pct(mdd1y(k)) }, { hh: 'vs 52-wk high', num: 1, f: (k) => sgn(lastOf(k)[1] / hiLo52(k)[1] - 1) }, { hh: '6-month trend', html: 1, f: (k) => spark(k, 182) }]), perf, 'Price returns in local currency', 'tPerf') +
    '<div class="cap">3. Valuation</div>' +
    tblX([{ hh: 'Company', html: 1, f: (k) => fav(k) + esc(CO[k].short) }, { hh: 'Price' + pv('R'), num: 1, f: (k) => pxFmt(k, CO[k].px) }, { hh: 'Mkt cap €' + pv('D'), num: 1, f: (k) => eurM(CO[k].mcap_eur) }, { hh: 'EV' + pv('D'), num: 1, f: (k) => locM(k, CO[k].ev) },
      { hh: 'EPRA NTA/sh' + pv('R'), num: 1, f: (k) => money(k, CO[k].nta, 1) }, { hh: 'P/NTA' + pv('D'), num: 1, heat: 'lo', f: (k) => x1(CO[k].pnta, 2) }, { hh: 'P/E EPRA' + pv('D'), num: 1, heat: 'lo', f: (k) => x1(CO[k].pe) }, { hh: 'P/E cons. FY+1' + pv('D'), num: 1, heat: 'lo', f: (k) => x1(CO[k].px / CONS[k].eps1[0]) }, { hh: 'Div. yield' + pv('D'), num: 1, heat: 'hi', f: (k) => pct(CO[k].yld) },
      { hh: 'LTV' + pv('R'), num: 1, heat: 'lo', f: (k) => pct(CO[k].ltv) }, { hh: 'ND / EBITDA' + pv('R'), num: 1, heat: 'lo', f: (k) => x1(CO[k].ndebitda) + (k === 'SAFE' ? '*' : '') }, { hh: 'Implied yield' + pv('D'), num: 1, heat: 'hi', f: (k) => pct(CO[k].noi_y || CO[k].ebitda_y) },
      { hh: 'Valuer cap rate' + pv('R'), num: 1, f: (k) => CO[k].cap ? pct(CO[k].cap) : 'pending' }, { hh: 'Cap − 10y govt' + pv('D'), num: 1, heat: 'hi', f: (k) => CO[k].cap ? (CO[k].cap * 100 - gov[k]).toFixed(2) + 'pp' : '—' }, { hh: 'NTA Δ +50bp' + pv('D'), num: 1, f: (k) => sgn(ntaShock(k, 0.005)) }], KEYS, null, 'tVal') +
    '<p class="src">Implied yield = NOI ÷ EV (Shurgard FY25 NOI €294.6m, Big Yellow FY26 store EBITDA £146.5m); Safestore EBITDA ÷ EV, a lower bound. *Safestore ND/EBITDA derived from FY25 underlying EBITDA. Bonds: Bund for Shurgard, gilt for the UK names.</p>' +
    '<div class="grid2">' + chartBox('cPnta', 'Price / EPRA NTA (x)', '1.00 = NAV. NTA dates: Shurgard Sep-26, Safestore Apr-26, Big Yellow Sep-26.') + chartBox('cYld', 'Implied yield vs valuer cap rate vs 10-year government bond (%)', 'Mid-Nov 2026 bond yields.') + '</div>' +
    '<div class="cap">4. Operations</div>' +
    tblX([{ hh: 'Company', html: 1, f: (k) => fav(k) + esc(CO[k].short) }, { hh: 'LFL revenue' + pv('R'), html: 1, num: 1, f: (k) => arrow(CO[k].lfl) }, { h: 'Period', f: (k) => CO[k].lfl_lbl.split(', ').pop() }, { hh: 'Occupancy' + pv('R'), num: 1, heat: 'hi', f: (k) => pct(CO[k].occ) }, { h: 'Basis', f: (k) => CO[k].occ_lbl }, { hh: 'Rent / rate' + pv('R'), html: 1, num: 1, f: (k) => arrow(CO[k].rentg) }, { h: 'Stores', num: 1, f: (k) => fmt(CO[k].stores) }, { h: 'Space', f: (k) => CO[k].area }, { h: 'Countries', f: (k) => CO[k].countries }], KEYS, null, 'tScore') +
    '<div class="grid2">' + chartBox('cLfl', 'LFL / same-store revenue growth by period (%)', 'Shurgard same-store quarterly; Safestore LFL quarterly; Big Yellow LFL half-yearly.') + chartBox('cTgt', 'Consensus target upside and buy ratings (%)', 'Yahoo Finance, 20 Dec 2026: mean target vs last close, and share of buy ratings.') + '</div>' +
    '<div class="cap">5. Consensus (Yahoo Finance)</div>' +
    tblX([{ hh: 'Company', html: 1, f: (k) => fav(k) + esc(CO[k].short) }, { hh: 'Analysts', num: 1, f: (k) => CONS[k].nA }, { hh: 'Ratings', html: 1, f: (k) => ratingBar(CONS[k].rec).split('<div class="note"')[0] }, { hh: 'Mean target', num: 1, f: (k) => pxFmt(k, CONS[k].tMean) }, { hh: 'Upside', html: 1, num: 1, f: (k) => arrow(CONS[k].tMean / CO[k].px - 1) }, { hh: 'Range', num: 1, f: (k) => pxFmt(k, CONS[k].tLo) + '–' + pxFmt(k, CONS[k].tHi) },
      { h: 'Current FY', f: (k) => CONS[k].fy0 }, { hh: 'EPS', num: 1, f: (k) => k === 'SHUR' ? '€' + CONS[k].eps0[0].toFixed(2) : CONS[k].eps0[0].toFixed(1) + 'p' }, { hh: 'EPS next FY', num: 1, f: (k) => k === 'SHUR' ? '€' + CONS[k].eps1[0].toFixed(2) : CONS[k].eps1[0].toFixed(1) + 'p' }, { hh: 'EPS growth', html: 1, num: 1, f: (k) => arrow(CONS[k].eps1[0] / CONS[k].eps0[0] - 1) }, { hh: '90-day revision (next FY)', html: 1, num: 1, f: (k) => arrow(CONS[k].eps1[0] / CONS[k].eps1[4] - 1) }], KEYS, null, 'tCons') +
    '<div class="cap">6. Sensitivity</div><div id="scen"></div>';
  d.querySelectorAll('.tile[data-go]').forEach((t) => t.onclick = () => showTab(t.dataset.go));
  priceChart('pcComps', { keys: perf });
  vchart('cPnta', 'bar', KEYS.map((k) => CO[k].short), [bar('P/NTA', KEYS.map((k) => +CO[k].pnta.toFixed(2)), KEYS.map((k) => SM[k].color))], { legend: false, min: 0, max: 1.1, dp: 2, yTitle: 'x' });
  vchart('cYld', 'bar', KEYS.map((k) => CO[k].short), [bar('Implied yield', KEYS.map((k) => +(((CO[k].noi_y || CO[k].ebitda_y)) * 100).toFixed(2)), C.r9), bar('Valuer exit cap rate', KEYS.map((k) => CO[k].cap ? +(CO[k].cap * 100).toFixed(1) : null), C.r3), bar('10-year government bond', KEYS.map((k) => gov[k]), C.b6)], { yTitle: '%', dp: 1 });
  const L0 = DATA.lfl, labs = ['Sep-25', 'Oct-25', 'Mar-26', 'Apr-26', 'Jun-26', 'Jul-26', 'Sep-26', 'Oct-26'];
  const at = (k) => labs.map((lb) => { const r = L0.find((x) => x[0] === k && mmmyy(x[1]) === lb); return r ? +(r[3] * 100).toFixed(1) : null; });
  vchart('cLfl', 'line', labs, KEYS.map((k) => line(CO[k].short, at(k), SM[k].color, { pointRadius: 4 })), { yTitle: '% growth', zero: true });
  vchart('cTgt', 'bar', KEYS.map((k) => CO[k].short), [bar('Target upside (%)', KEYS.map((k) => +((CONS[k].tMean / CO[k].px - 1) * 100).toFixed(1)), KEYS.map((k) => SM[k].color)), bar('Buy or strong buy (% of analysts)', KEYS.map((k) => { const r = CONS[k].rec; return +((r[0] + r[1]) / r.reduce((a, b) => a + b, 0) * 100).toFixed(0); }), C.grey)], { dp: 0 });
  viewScenario(document.getElementById('scen'), true);
}

// ---------------------------------------------------------------- coverage universe and listed peers
const DKIND = { res: ['Results', '#7a0c06'], tr: ['Transcript', '#0e2f3f'], pdf: ['PDF', '#5a6b73'], xls: ['Excel', '#1f7a43'], quartr: ['Quartr', '#3b5bdb'] };
const docA = (x, txt) => { const f = DATA.files && DATA.files[x[3]];
  if (x[3].startsWith('docs/')) return f ? '<a href="data:application/pdf;base64,' + f + '" download="' + esc(x[3].slice(5)) + '">' + esc(txt) + '</a>' : (x[5] ? lnk(x[5], txt + ' (Quartr)') : esc(txt));
  return lnk(x[3], txt); };
const docRow = (x) => '<div class="ditem"><span class="dk" style="background:' + DKIND[x[2]][1] + '">' + DKIND[x[2]][0] + '</span><div><div class="dt">' + docA(x, x[0]) + '</div><div class="dn">' + (x[1] ? dmy(x[1]) + ' · ' : '') + esc(x[4]) + (x[5] && x[3].startsWith('docs/') && DATA.files && DATA.files[x[3]] ? ' · ' + lnk(x[5], 'listen on Quartr') : '') + '</div></div></div>';
const docList = (k) => '<div class="dlist">' + DATA.docs[k].map(docRow).join('') + '</div>';
const subnav = (act) => '<div class="subnav"><button data-go="cov"' + (act === 'cov' ? ' class="on"' : '') + '>Overview</button>' + KEYS.map((k) => '<button data-go="' + k + '"' + (act === k ? ' class="on"' : '') + '>' + fav(k) + esc(CO[k].short) + '</button>').join('') + '<span class="note">Falcore coverage: Shurgard, Safestore, Big Yellow</span></div>';
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.subnav [data-go], .covcard[data-go]'); if (b) { e.preventDefault(); showTab(b.dataset.go); } });
function viewCov(d) {
  const tot = KEYS.reduce((a, k) => a + CO[k].mcap_eur, 0), st = KEYS.reduce((a, k) => a + CO[k].stores, 0);
  d.innerHTML = subnav('cov') + T('The three covered names: Shurgard across seven countries, Safestore in the UK, Paris and beyond, Big Yellow in the UK', 'Combined market cap ' + eurM(tot) + ' across ' + fmt(st) + ' stores. All three trade below EPRA NTA. Click a card for the full profile.', 'Coverage Universe') +
    '<div class="covgrid">' + KEYS.map((k) => { const c = CO[k], cs = CONS[k], up = DATA.upcoming.find((u) => u[1] === k && u[0] >= DATA.today);
      return '<a href="#" class="covcard" data-go="' + k + '"><div class="ch">' + logoChip(k, 30) + '<span class="cx">' + esc(c.tk) + ' · ' + esc(c.exch) + '</span></div>' +
        '<div class="cp"><b>' + pxFmt(k, c.px) + '</b> ' + arrow(dayChg(k)[0]) + '<span class="yt">YTD ' + sgn(retOver(k, 'YTD')) + '</span></div>' + spark(k, 182, 320, 46) +
        '<div class="cm">' + [['P/NTA', x1(c.pnta, 2)], ['Div. yield', pct(c.yld)], ['LTV', pct(c.ltv)], ['LFL revenue', sgn(c.lfl)], ['Occupancy', pct(c.occ)], ['Target upside', sgn(cs.tMean / c.px - 1)]].map((m) => '<div><span>' + m[0] + '</span><b>' + m[1] + '</b></div>').join('') + '</div>' +
        ratingBar(cs.rec).split('<div class="note"')[0] +
        '<p class="cd">' + esc(DATA.desc[k]) + '</p>' + (up ? '<div class="cn">Next: <b>' + dmy(up[0]) + '</b> · ' + esc(up[2]) + '</div>' : '') + '<div class="cgo">Open profile →</div></a>'; }).join('') + '</div>' +
    '<div class="grid2">' + chartBox('cCovP', 'Price / EPRA NTA vs loan-to-value', 'Bubble size = market cap (€).') + chartBox('cCovR', 'Returns: YTD and 1 year (%)', 'Price returns, local currency.') + '</div>' +
    '<div class="cap">Latest results and call transcripts</div><div class="covdocs">' + KEYS.map((k) => '<div class="covdoc"><div class="ch">' + logoChip(k, 24) + '</div>' + docList(k) + '</div>').join('') + '</div>' +
    '<p class="src">Results, presentations and Shurgard\'s transcript link to the company IR sites (checked ' + dmy(DATA.today) + '). Safestore and Big Yellow do not publish transcripts: ' + (DATA.files && Object.keys(DATA.files).length ? 'those PDFs are generated from Quartr and download straight from this file; Quartr text is licensed to PromCap\'s subscription for internal research.' : 'those link to Quartr (login required).') + '</p>' +
    '<div class="cap">Key dates across the coverage</div><div class="feed">' + DATA.upcoming.filter((u) => u[0] >= DATA.today && (KEYS.includes(u[1]))).map((u) => '<div class="it"><div class="d">' + dmy(u[0]) + ' · in ' + (-ageD(u[0])) + ' days · ' + esc(CO[u[1]].short) + pv(u[3]) + '</div><div class="h">' + esc(u[2]) + '</div></div>').join('') + '</div>';
  if (HAS_CHART) {
    if (CH.cCovP) CH.cCovP.destroy();
    CH.cCovP = new Chart(document.getElementById('cCovP'), { type: 'bubble', data: { datasets: KEYS.map((k) => ({ label: CO[k].short, data: [{ x: +(CO[k].ltv * 100).toFixed(1), y: +CO[k].pnta.toFixed(2), r: 8 + Math.sqrt(CO[k].mcap_eur) / 6 }], backgroundColor: SM[k].color + 'cc', borderColor: '#fff' })) },
      options: { plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => c.dataset.label + ': LTV ' + c.raw.x + '%, P/NTA ' + c.raw.y + 'x' } } }, scales: { x: { min: 10, max: 35, title: { display: true, text: 'Loan-to-value, %' }, grid: { color: C.grid } }, y: { min: 0.3, max: 1.0, title: { display: true, text: 'Price / EPRA NTA (x)' }, grid: { color: C.grid } } } } });
  }
  vchart('cCovR', 'bar', KEYS.map((k) => CO[k].short), [bar('YTD', KEYS.map((k) => +(retOver(k, 'YTD') * 100).toFixed(1)), KEYS.map((k) => SM[k].color)), bar('1 year', KEYS.map((k) => +(retOver(k, '1Y') * 100).toFixed(1)), C.grey)], { dp: 0, yTitle: '%' });
}
const TIER = { pure: ['Pure plays', 'Self storage is the business, with stores in Europe'], stake: ['Indirect exposure: listed owners of a self-storage platform or business line', 'Storage is a minority of the business'], adj: ['Adjacent: urban and logistics warehouse REITs', 'No self-storage stake; same land, rent and cap-rate drivers (PromCap research)'] };
function viewPeers(d) {
  const P = DATA.peers, PC = DATA.peercat, FXU = DATA.fxusd, eur = (p, v) => v == null ? null : v * FXU[{ ZAc: 'ZAR', GBp: 'GBP' }[p[4]] || p[4]] / FXU.EUR;
  const pk = (p) => Y2K[p[0]], isCov = (p) => KEYS.includes(pk(p)), cat = (p) => PC[p[0]][0];
  const live = (p) => { const k = pk(p); return KEYS.includes(k) ? CO[k].px : p[5]; };
  const ret = (p, per) => { const k = pk(p); return k && SER[k] && SER[k].length ? retOver(k, per) : null; };
  const pxs = (p) => { const v = live(p); return p[4] === 'GBp' ? fmt(v, v < 100 ? 2 : 0) + 'p' : p[4] === 'ZAc' ? 'R' + fmt(v / 100, 2) : ({ EUR: '€', USD: '$' }[p[4]] || '') + fmt(v, v < 1 ? 3 : 2); };
  const mc = (p) => { const k = pk(p); return KEYS.includes(k) ? CO[k].mcap_eur * 1e6 : eur(p, p[7]); };
  const rows = (c) => P.filter((p) => cat(p) === c).sort((a, b) => mc(b) - mc(a));
  const pureEU = rows('pure').reduce((a, p) => a + mc(p), 0);
  const head = '<tr><th>Company</th><th>Market</th><th>Exchange</th><th class="num">Price</th><th class="num">1 day</th><th class="num">YTD</th><th class="num">1 year</th><th class="num">Mkt cap €bn</th><th class="num">EV / EBITDA</th><th class="num">Div. yield</th><th class="num">P/E fwd</th><th class="num">Revenue growth</th><th class="num">Target upside</th><th class="num">Analysts</th><th>6-month trend</th></tr>';
  const tr = (p) => { const k = pk(p), cov = isCov(p), r1 = cov ? dayChg(k)[0] : p[6];
    return '<tr class="' + (cov ? 'cov' : '') + '"><td style="min-width:260px">' + (cov ? fav(k) : '<i class="sw" style="background:' + SM[k].color + '"></i>') + '<b>' + esc(p[1]) + '</b>' + (cov ? ' <span class="tag">covered</span>' : '') + '<br><span class="note" style="margin:0">' + esc(PC[p[0]][1]) + '</span></td><td>' + esc(p[2]) + '</td><td>' + esc(p[3]) + '</td><td class="num">' + pxs(p) + '</td><td class="num">' + arrow(r1) + '</td>' +
      ['YTD', '1Y'].map((per) => { const r = ret(p, per); return '<td class="num"><span class="hc" style="' + heatCell(r, 0.4, 0.4) + '">' + sgn(r) + '</span></td>'; }).join('') +
      '<td class="num">' + fmt(mc(p) / 1e9, mc(p) < 1e8 ? 3 : 2) + '</td><td class="num">' + (p[14] && p[14] > 0 ? x1(p[14]) : '—') + '</td><td class="num">' + pct(p[10]) + '</td><td class="num">' + (p[12] && p[12] > 0 ? x1(p[12]) : '—') + '</td><td class="num">' + arrow(p[19]) + '</td><td class="num">' + (p[16] ? arrow((cov ? CONS[k].tMean : p[16]) / live(p) - 1) : '—') + '</td><td class="num">' + (p[17] || '—') + '</td><td>' + (SER[k] && SER[k].length ? spark(k, 182) : '') + '</td></tr>'; };
  const grp = (c) => '<tr class="tier"><td colspan="15"><b>' + esc(TIER[c][0]) + '</b> <span class="note" style="margin:0">' + esc(TIER[c][1]) + '</span></td></tr>' + rows(c).map(tr).join('');
  d.innerHTML = T('Europe\'s listed self storage is five pure plays worth €' + fmt(pureEU / 1e9, 1) + 'bn; most of the market is privately owned', 'Pure plays first, then listed companies with self storage on the side, then adjacent warehouse REITs. Covered names highlighted and live; others at the last close (Yahoo Finance, 19–21 Dec 2026). US and other non-European names removed.', 'Listed Peers') +
    findings([['Only five listed companies run self storage as their main business with stores in Europe: Shurgard, Safestore, Big Yellow, Cityvarasto and Stor-Age (through Storage King UK).' + pv('R'), 'Take-privates shrank the pool: 24Storage (2022) and Self Storage Group (2023) went to TIAA/Nuveen, and Lok\'nStore to Shurgard (2024).'],
      ['Listed indirect exposure is thin. Sirius runs self storage inside its German and UK business parks (revenue just above €6m) and is buying UK development sites; Renta Corporación owns 70% of Spanish platform Cabe (47 assets, €80m).' + pv('R'), 'For Renta, Cabe is large against its €18m market cap; for Sirius it is a small slice of the business.'],
      ['The adjacent logistics REITs trade richer: EV/EBITDA 18.5x (WDP), 20.6x (Montea) and 33.9x (Segro), against 16–17x for the three covered names.' + pv('R'), 'They own no storage stakes; they belong here as a read-across on urban land values and cap rates, not as peers on operations.']]) +
    '<div class="cap">1. Listed universe by type of exposure</div>' +
    '<div class="tw"><table class="t" id="tPeers"><thead>' + head + '</thead><tbody>' + ['pure', 'stake', 'adj'].map(grp).join('') + '</tbody></table></div>' +
    '<p class="src">Yahoo Finance quote summaries (prices at the last close; covered names update live). Market caps in euro at Yahoo FX. EV/EBITDA, revenue growth and margins are Yahoo trailing figures. Exposure notes: company announcements (Sirius 25 Jun 2026; Renta H1 2026; Stor-Age and Moorfield), checked 21 Dec 2026.</p>' +
    '<div class="chartcell"><div class="cap">2. Share prices, rebased (local currency)</div><div id="pcPeers_w"></div><div class="src">Yahoo Finance; weekly before Dec-25, daily after. Cityvarasto\'s series starts later.</div></div>' +
    '<div class="grid2">' + chartBox('cPeerEV', 'EV / EBITDA (x)', 'Yahoo Finance trailing. Coloured: covered; teal: other pure plays and indirect; grey: adjacent.') + chartBox('cPeerDY', 'Dividend yield (%)', 'Yahoo Finance, trailing.') + '</div>' +
    '<div class="cap">3. Private capital behind European platforms</div>' + tblX([{ h: 'Investor', f: (r) => r[0] }, { h: 'Platform', f: (r) => r[1] }, { h: 'Position', f: (r) => r[2] }, { hh: 'Source', html: 1, f: (r) => lnk(r[3], 'link') }], DATA.privcap, null, 'tPriv2') +
    '<p class="src">Not listed unless stated. Public Storage (35% of Shurgard) is left out as a US company.</p>' +
    '<div class="cap">4. European operators taken off the market</div>' + tblX([{ h: 'Company', f: (r) => r[0] }, { h: 'Market', f: (r) => r[1] }, { h: 'What happened', f: (r) => r[2] }], DATA.delisted, null, 'tDel') +
    '<p class="src">IPE Real Assets and Skatteverket (24Storage); Oslo Børs notices (Self Storage Group); Shurgard (2024).</p>';
  priceChart('pcPeers', { keys: ['SHUR', 'SAFE', 'BYG', 'CITY', 'SSS', 'SRE', 'REN', 'MONT', 'WDP', 'SGRO'], on: ['SHUR', 'SAFE', 'BYG', 'CITY', 'SSS', 'SRE', 'SGRO'] });
  const col = (p) => isCov(p) ? SM[pk(p)].color : cat(p) === 'adj' ? '#ced4da' : '#3e8e9e';
  const nm = (p) => SM[pk(p)].name.replace(/ \(.*\)$/, '');
  const ev = P.filter((p) => p[14] && p[14] > 0).sort((a, b) => b[14] - a[14]);
  vchart('cPeerEV', 'bar', ev.map(nm), [bar('EV / EBITDA', ev.map((p) => p[14]), ev.map(col))], { legend: false, horizontal: true, dp: 1 });
  const dy = P.filter((p) => p[10]).sort((a, b) => b[10] - a[10]);
  vchart('cPeerDY', 'bar', dy.map(nm), [bar('Dividend yield', dy.map((p) => +(p[10] * 100).toFixed(2)), dy.map(col))], { legend: false, horizontal: true, dp: 1 });
}

function ntaShock(k, sh) { const c = CO[k], cap = c.cap || 0.055, dv = c.prop * (cap / (cap + sh)) - c.prop, nta = c.nta * (c.cur === 'EUR' ? 1 : 0.01) * c.shares; return dv / nta; }
function viewPlayers(d) {
  const F = DATA.foot, ctys = ['GB', 'FR', 'NL', 'DE', 'ES', 'SE', 'BE', 'DK', 'AT', 'IT', 'FI'];
  const SHREV = Object.values(F.SHUR).reduce((a, x) => a + (x.rev || 0), 0);
  const cnt = (g, iso) => ST.filter((r) => (g === 'BYG' ? (r.g === 'BYG' || r.g === 'ARM') : r.g === g) && r.cc === iso).length;
  const privIn = (iso) => ST.filter((r) => r.g === 'PRIV' && r.cc === iso).length;
  const card = (k, body) => '<div class="card"><div class="co" style="border-left:4px solid ' + OP_COL(k) + ';padding-left:10px"><b>' + esc(k === 'CITY' ? 'Cityvarasto' : CO[k].name) + '</b></div>' + body + '</div>';
  const PB = ['Storebox', 'Homebox', 'Bluespace', 'MyPlace', 'Access', 'UKSC', 'Annexx'];
  const PINFO = { Storebox: 'Austria-founded, unstaffed micro-storage in towns', Homebox: 'Self-described French market leader (130+ centres)', Bluespace: 'Spain-focused, Madrid, Barcelona, Basque Country', MyPlace: 'German and Austrian cities', Access: 'UK, London-weighted', UKSC: 'UK regions', Annexx: 'French regional cities', OhMyBox: 'Madrid and Barcelona' };
  const pc = (b) => { const rs = ST.filter((r) => r.b === b), by = {}; rs.forEach((r) => { by[r.cc] = (by[r.cc] || 0) + 1; }); return [rs.length, Object.entries(by).sort((a, c) => c[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', ')]; };
  d.innerHTML = T('Shurgard is pan-European, Safestore is the UK plus Paris and new continental markets, Big Yellow is London', 'Ownership, footprint and the private chains that compete with the covered companies. The four largest operators hold about 28% of European occupied space (Mordor Intelligence, 2024).', 'Landscape') +
    '<div class="cards">' +
    card('SHUR', '<p>' + fmt(CO.SHUR.stores) + ' stores (275 same-store, 63 non-same-store), ' + CO.SHUR.area + ' in seven countries' + pv('R') + '. Public Storage is the anchor shareholder. Lok\'nStore (28 UK stores, 2024) reached 83.6% occupancy in Q3. BBB+ (S&P), fully unencumbered.</p><p class="note">Pipeline: 29 projects, 151,700 sqm, €385m to 2028 (21 under construction). FY26 guidance cut in August, reiterated in November.' + pv('R') + '</p>') +
    card('SAFE', '<p>' + fmt(CO.SAFE.stores) + ' wholly owned stores plus joint ventures: 144 UK, 36 Paris, 17 Spain, 15 Netherlands, 7 Belgium; 10 Germany (Carlyle JV) and 12 Italy (Nuveen JV)' + pv('R') + '. MLA 9.69m sq ft after 416,600 sq ft added in FY26.</p><p class="note">Oct 2026: 10% of a new French regional JV with Patron and DeA Capital (≤ €5m equity). FY results 14 Jan 2027.' + pv('R') + '</p>') +
    card('BYG', '<p>' + fmt(CO.BYG.stores) + ' stores (91 Big Yellow, 24 Armadillo)' + pv('R') + '; 75% of store revenue from London and commuter towns. MLA 6.9m sq ft; pipeline 10 sites, 0.8m sq ft. LTV 17%, net debt / EBITDA 3.5x.</p><p class="note">Blackstone walked away Dec 2025; Ancora and Irenic (about 4% each) pushing for a sale since Oct 2026; board keeps "all options" under review.' + pv('R') + '</p>') +
    card('CITY', '<p>Finland\'s leading operator, about 100 facilities at end-2025' + pv('R') + ', Nasdaq First North. Reference only.</p><p class="note">Other large privates not yet mapped: SureStore, Storage King (Stor-Age), Lagerboks, Nettolager, Self Storage Group (private since 2023), Cinch (QuadReal, 2026), Locabox, Zebrabox.</p>') + '</div>' +
    '<div class="cap">1. Where the covered companies operate, by country</div>' +
    '<p class="note" style="margin:4px 0 8px"><b>Takeaways.</b> The UK is Europe\'s largest market and the only one where all three compete. Shurgard is the only covered name spread across the Continent: even its largest country, the UK, brings only a quarter of revenue. Germany and Spain are large markets where the listed names are small and private chains hold most stores.</p>' +
    tblX([{ h: 'Country', f: (i) => (COUNTRY[i] || {}).name || i },
      { hh: 'Market space (m sq m)' + pv('R'), num: 1, f: (i) => COUNTRY[i] ? fmt(COUNTRY[i].space / 1e6, 2) : '—' },
      { hh: 'Sq m per 1,000 people' + pv('D'), num: 1, f: (i) => COUNTRY[i] && COUNTRY[i].per1k ? fmt(COUNTRY[i].per1k, 0) : '—' },
      { hh: 'Occupancy' + pv('R'), num: 1, f: (i) => COUNTRY[i] ? pct(COUNTRY[i].occ) : '—' },
      { hh: 'Shurgard stores' + pv('R'), num: 1, f: (i) => F.SHUR[i] && F.SHUR[i].stores ? fmt(F.SHUR[i].stores) : '—' },
      { hh: 'Share of Shurgard revenue' + pv('D'), num: 1, f: (i) => F.SHUR[i] ? pct(F.SHUR[i].rev / SHREV) : '—' },
      { hh: 'Safestore stores' + pv('R'), num: 1, f: (i) => F.SAFE[i] ? fmt(F.SAFE[i].stores) + (F.SAFE[i].note && /joint venture/i.test(F.SAFE[i].note) ? ' (JV)' : '') : '—' },
      { hh: 'Big Yellow stores' + pv('R'), num: 1, f: (i) => F.BYG[i] ? fmt(F.BYG[i].stores) : '—' },
      { hh: 'Private chain stores on the map' + pv('R'), num: 1, f: (i) => privIn(i) || '—' }], ctys.slice().sort((a, b) => ((COUNTRY[b] || {}).space || 0) - ((COUNTRY[a] || {}).space || 0)), null, 'tFoot') +
    '<p class="src">Store counts as reported: ' + qsrc(Q.SHUR_Q3_cty, 'Shurgard Q3-26') + ' (338 stores at end-September; revenue Q3-26), ' + qsrc(Q.SAFE_Q4, 'Safestore Q4-26') + ', ' + qsrc(Q.BYG_H1, 'Big Yellow H1 FY27') + ' (incl. 24 Armadillo). Market space, density and occupancy: FEDESSA 2025. Private chains: only the chains on the map, so a floor, not a total.</p>' +
    '<p class="note"><b>Map coverage.</b> Shurgard: 365 stores on the map, from its own store finder; that is more than the 338 reported because the finder also lists stores opened since September, three still under construction and UK stores Shurgard runs for other owners. Safestore: ' + fmt(ST.filter((r) => r.g === 'SAFE').length) + ' of ' + fmt(Object.values(F.SAFE).reduce((a, x) => a + (x.stores || 0), 0)) + ' including the joint ventures. Big Yellow and Armadillo: ' + fmt(ST.filter((r) => r.g === 'BYG' || r.g === 'ARM').length) + ' of ' + fmt(CO.BYG.stores) + ', the rest being added from bigyellow.co.uk.</p>' +
    '<div class="cap">2. Private chains on the map</div>' +
    tblX([{ h: 'Chain', f: (b) => BRAND[b] }, { hh: 'Mapped stores' + pv('R'), num: 1, f: (b) => fmt(pc(b)[0]) }, { h: 'Countries', f: (b) => pc(b)[1] }, { h: 'Profile', f: (b) => PINFO[b] }, { h: 'Owner / backer', f: (b) => DATA.backer[b] || '—' }], PB, null, 'tPriv') +
    '<div class="grid2">' + chartBox('cShMix', '3. Shurgard revenue by country, Q3-26 (€m)', qsrc(Q.SHUR_Q3_cty, 'Shurgard Q3-26') + '.') + chartBox('cMapped', '4. Mapped stores by country and operator', 'Market Map store layer.') + '</div>' +
    chartBox('cFed', '5. Rent and occupancy by country', 'Further right means higher rent, further up means fuller stores, and a larger bubble means more storage space in the country. Red: markets where Shurgard, Safestore or Big Yellow operates. Whole-market averages, FEDESSA/CBRE 2025 survey (at 31 Mar 2025).', true) +
    '<div class="cap">6. Scale and balance sheet</div>' +
    tblX([{ h: 'Company', f: (k) => CO[k].name }, { h: 'Listing', f: (k) => CO[k].exch }, { h: 'Year end', f: (k) => CO[k].fy }, { hh: 'Stores' + pv('R'), num: 1, f: (k) => fmt(CO[k].stores) }, { h: 'Space', f: (k) => CO[k].area }, { hh: 'Property value' + pv('R'), num: 1, f: (k) => locM(k, CO[k].prop) }, { hh: 'Net debt' + pv('R'), num: 1, f: (k) => locM(k, CO[k].nd) }, { hh: 'LTV' + pv('R'), num: 1, heat: 'lo', f: (k) => pct(CO[k].ltv) }, { h: 'Next event', f: (k) => CO[k].next }], KEYS, null, 'tScale');
  const SH = F.SHUR, sk = Object.keys(SH).sort((a, b) => SH[b].rev - SH[a].rev);
  vchart('cShMix', 'bar', sk.map((i) => COUNTRY[i].name), [bar('Revenue €m', sk.map((i) => SH[i].rev), C.r9)], { legend: false, horizontal: true });
  const mc = ['GB', 'FR', 'DE', 'ES', 'NL', 'AT', 'SE', 'BE', 'DK'];
  vchart('cMapped', 'bar', mc.map((i) => COUNTRY[i].name), GROUPS.map((g) => bar(SG[g].name, mc.map((i) => ST.filter((r) => r.g === g && r.cc === i).length), SG[g].color, { stack: 's' })), { horizontal: true, tooltip: {} });
  vchart('cFed', 'bubble', null, DATA.countries.map((c) => ({ label: c.name, data: [{ x: c.rent, y: +(c.occ * 100).toFixed(1), r: Math.max(4, Math.sqrt(c.space / 1e4) * 1.1) }], backgroundColor: ['GB', 'FR', 'NL', 'DE', 'SE', 'BE', 'DK', 'ES', 'IT'].includes(c.iso) ? 'rgba(122,12,6,.55)' : 'rgba(46,123,150,.45)', borderColor: '#fff' })), { scatter: true, legend: false, xTitle: 'Average net rent, € per sq m a year', yTitle: 'Average occupancy, %', zero: false, min: 70, max: 92, xmin: 120, xmax: 540, tooltip: { callbacks: { label: (c) => { const r = DATA.countries[c.datasetIndex]; return r.name + ': €' + r.rent + ', ' + pct(r.occ) + ', ' + fmt(r.space / 1e6, 2) + 'm sq m'; } } } });
  if (CH.cMapped) { CH.cMapped.options.scales.x.stacked = true; CH.cMapped.options.scales.y.stacked = true; CH.cMapped.update(); }
}
function viewSources(d) {
  const S = DATA.sources;
  const stat = (s) => { if (!s[2]) return 'FAIL'; const a = ageD(s[2]); return a <= s[5] ? 'PASS' : a <= s[5] * 1.5 ? 'FLAG' : 'FAIL'; };
  d.innerHTML = T('Sources, freshness and what is still missing', 'Freshness against ' + dmy(DATA.today) + ': PASS within the normal update cycle, FLAG ageing, FAIL missing or overdue. Tags: R reported, D derived, E estimated, A assumed or pending.', 'Sources & Data Gaps') +
    tblX([{ h: 'Dataset', f: (s) => s[0] }, { hh: 'Source', html: 1, f: (s) => s[4] ? lnk(s[4], s[1]) : esc(s[1]) }, { h: 'As of', f: (s) => dmy(s[2]) }, { h: 'Age (days)', num: 1, f: (s) => s[2] ? fmt(ageD(s[2])) : '—' }, { hh: 'Tag', html: 1, f: (s) => pv(s[3]) }, { hh: 'Status', html: 1, f: (s) => '<span class="st ' + stat(s) + '">' + stat(s) + '</span>' }], S, null, 'tSrc') +
    '<div class="cap">Gaps, in order of value</div><ol class="find">' +
    '<li><b>FactSet consensus (SHUR-BE, SAFE-GB, BYG-GB).</b> Yahoo now supplies targets, ratings and EPS for two years. Still missing: consensus EPRA NTA and DPS 2026–2028E, P/NTA and implied cap rate history.</li>' +
    '<li><b>Safestore FY26 valuation (14 Jan 2027).</b> Exit cap rates by market, NTA per share, LTV; replaces the 5.5% assumption in Sensitivity.</li>' +
    '<li><b>31 Big Yellow and Armadillo stores not yet located.</b> The bigyellow.co.uk store pages hold exact coordinates; being added a few per week.</li>' +
    '<li><b>FEDESSA 2026 country table.</b> 2026 headline figures loaded; country breakdown is still the 2025 survey.</li></ol>' +
    '<div class="cap">Method notes</div><p class="note">Market cap = price × shares outstanding (Stockopedia/6ix). EV = market cap + latest reported net debt, excluding leases. P/NTA uses the latest reported EPRA NTA per share (Safestore Apr-26, Shurgard Sep-26, Big Yellow Sep-26). Prices: 5-year history from Yahoo Finance embedded in the file; on opening, the file fetches the latest daily closes from Alpha Vantage (free key, 25 calls a day shared by all users, cached 6 hours per browser) and recomputes market cap, P/NTA, yields and returns. Company figures link to the primary document in Quartr; Quartr links open for Quartr users only.</p>';
}

function viewMacro(d) {
  const M = DATA.macro, R = DATA.rates;
  d.innerHTML = T('Policy rates: ECB ' + M.ecb.toFixed(2) + '%, Bank of England ' + M.boe.toFixed(2) + '%. 10-year yields: Bund about ' + M.bund.toFixed(1) + '%, gilt about ' + M.gilt.toFixed(1) + '%', 'Policy rates, bond yields and housing activity, plus the structural supply gap versus the US.', 'Macro & Demand') +
    findings([['The ECB raised rates three times in 2026, to a 2.75% deposit rate; the Bank of England raised to 4% in November and held in December (5–4 vote).' + pv('R'), 'Reversal of the 2025 cutting cycle on the energy-driven inflation rebound (euro area HICP 3.7% in November).'],
      ['The 10-year gilt yield sits above 5.3%, against about 3.3–3.4% for the Bund.' + pv('R'), 'A ~2pp higher risk-free rate under UK valuations than continental ones.'],
      ['UK housing transactions fell 8% year on year in October (92,310).' + pv('R'), 'Housing moves are the largest domestic demand driver; Big Yellow cites domestic weakness since September.']]) +
    '<div class="tiles">' + [[M.ecb.toFixed(2) + '%', 'ECB deposit rate', M.ecb_note], [M.boe.toFixed(2) + '%', 'Bank of England rate', M.boe_note], ['~' + M.bund.toFixed(1) + '%', '10-year Bund', M.bund_note], ['~' + M.gilt.toFixed(1) + '%', '10-year gilt', M.gilt_note], [M.hicp + '%', 'Euro area inflation', M.hicp_note], [fmt(M.uk_tx), 'UK home sales (month)', M.uk_tx_note + ', ' + sgn(M.uk_tx_g) + ' y/y']].map((t) => '<div class="tile"><div class="v">' + t[0] + '</div><div class="l">' + esc(t[1]) + pv('R') + '</div><div class="p">' + esc(t[2]) + '</div></div>').join('') + '</div>' +
    '<div class="grid2">' + chartBox('cRates', '1. Policy rates, 2025–2026 (%)', 'ECB deposit facility rate and Bank of England Bank Rate, month-end level. Decisions: ECB 17 Dec 2026, BoE 17 Dec 2026.') +
    chartBox('cCap', '2. Storage per person: Europe is a fraction of the US (sq ft)', 'Savills, Self Storage 2025 research: Europe about 0.3, UK 0.94, US about 7 sq ft per person.') + '</div>' +
    '<div class="grid2">' + chartBox('cFlats', '3. Share of people living in flats (%)', 'Eurostat 2024. People in flats have less room to store things, a structural driver of demand in Spain and city centres.') +
    chartBox('cPer', '4. Storage space per 1,000 people by country (sq m)', 'FEDESSA 2025 space ÷ population 2025 (rounded). The US is about 650 sq m per 1,000 people.') + '</div>' +
    '<p class="src">Structural: 73% of EU city residents live in flats; 38% of Europeans surveyed by FEDESSA (2026) had never heard of self storage; city-centre planning limits new supply.' + pv('R') + '</p>';
  vchart('cRates', 'line', R.map((r) => mmmyy(r[0])), [line('ECB deposit rate', R.map((r) => r[1]), C.b9, { stepped: true, pointRadius: 0 }), line('BoE Bank Rate', R.map((r) => r[2]), C.r9, { stepped: true, pointRadius: 0 })], { zero: false, min: 1.5, max: 5, dp: 2, yTitle: '%' });
  const pc = M.per_cap_sqft;
  vchart('cCap', 'bar', Object.keys(pc), [bar('Sq ft per person', Object.values(pc), [C.grey, C.r9, C.b9])], { legend: false, dp: 1 });
  const fl = M.flats;
  vchart('cFlats', 'bar', Object.keys(fl), [bar('% in flats', Object.values(fl).map((v) => +(v * 100).toFixed(1)), Object.keys(fl).map((k) => k.startsWith('EU') ? C.grey : C.b9))], { legend: false, horizontal: true, max: 100 });
  const cs = [...DATA.countries].sort((a, b) => b.per1k - a.per1k);
  vchart('cPer', 'bar', cs.map((c) => c.name), [bar('sq m per 1,000 people', cs.map((c) => c.per1k), cs.map((c) => KEYS.some((k) => DATA.foot[k][c.iso]) ? C.r9 : C.r3))], { legend: false, horizontal: true });
}
// ---------------------------------------------------------------- scenarios: how occupancy, rent, costs and cap rates move NOI, value and NTA
const SC0 = { occ: 0, rent: 0, cost: 0, cap: 0 };
const SCP = { 'Today': { occ: 0, rent: 0, cost: 0, cap: 0 }, 'UK slowdown deepens': { occ: -2, rent: -1, cost: 3, cap: 50 }, 'Rate relief': { occ: 1, rent: 2, cost: 2, cap: -50 }, 'Valuers catch up with markets': { occ: 0, rent: 0, cost: 0, cap: 75 }, 'Strong recovery': { occ: 3, rent: 4, cost: 2, cap: -25 } };
let SC = { ...SC0 };
const MARGIN = { SHUR: 0.65, SAFE: 0.62, BYG: 0.70 };
function scOut(k) {
  const c = CO[k], m = MARGIN[k], occ0 = c.occ, cap0 = c.cap || 0.055;
  const rev = (1 + SC.rent / 100) * ((occ0 + SC.occ / 100) / occ0);         // revenue index
  const cost = (1 - m) * (1 + SC.cost / 100);
  const noi = (rev - cost) / m;                                              // NOI index vs today
  const cap = cap0 + SC.cap / 10000;
  const val = noi * cap0 / cap;                                              // value index
  const unit = c.cur === 'EUR' ? 1 : 0.01, ntaTot = c.nta * unit * c.shares;
  const dV = c.prop * (val - 1), nta = c.nta * (1 + dV / ntaTot);
  return { noi: noi - 1, val: val - 1, nta, ntaChg: dV / ntaTot, pnta: c.px / nta, ltv: c.ltv / val };
}
function viewScenario(d, embed) {
  const sl = (k, lbl, min, max, step, u) => '<div class="sl"><div class="sl-h">' + lbl + ' <span class="sl-v" id="v_' + k + '"></span></div><input type="range" id="s_' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + SC[k] + '" aria-label="' + lbl + '"><div class="sl-n"><span>' + min + u + '</span><span>' + max + u + '</span></div></div>';
  d.innerHTML = (embed ? '' : T('NTA is far more exposed to valuers catching up with bond yields than to a weaker consumer', 'Shock occupancy, rent, costs and the valuer cap rate; read the effect on NOI, property value, NTA per share, P/NTA and LTV. Simple and fully stated below; not a forecast.', 'Sensitivity')) +
    '<div class="scen-presets">' + Object.keys(SCP).map((p) => '<button class="btn sc-pre" data-p="' + esc(p) + '">' + esc(p) + '</button>').join('') + '</div>' +
    '<div class="scen-grid"><div class="scen-panel">' + sl('occ', 'Occupancy change', -5, 5, 0.5, 'pp') + sl('rent', 'Rent change', -5, 10, 0.5, '%') + sl('cost', 'Operating cost change', -2, 8, 0.5, '%') + sl('cap', 'Valuer cap rate shift', -100, 150, 5, 'bp') + '</div><div id="scOut"></div></div>' +
    '<p class="src"><b>Model.</b> Revenue scales with rent and occupancy (relative to today). Costs = (1 − NOI margin) × (1 + cost shock); margins: Shurgard 65%, Safestore 62%, Big Yellow 70%' + pv('A') + '. Value = NOI ÷ cap rate from each valuer\'s rate (Shurgard 5.1%, Big Yellow 5.7%, Safestore 5.5% assumed until 14 Jan). The full value change falls on equity.</p>';
  const upd = () => {
    ['occ', 'rent', 'cost', 'cap'].forEach((k) => { SC[k] = +document.getElementById('s_' + k).value; document.getElementById('v_' + k).textContent = (SC[k] > 0 ? '+' : '') + SC[k] + (k === 'cap' ? 'bp' : k === 'occ' ? 'pp' : '%'); });
    const out = KEYS.map((k) => [k, scOut(k)]);
    document.getElementById('scOut').innerHTML = tblX([{ h: 'Company', f: (r) => CO[r[0]].short }, { hh: 'NOI change' + pv('D'), num: 1, f: (r) => sgn(r[1].noi) }, { hh: 'Property value change' + pv('D'), num: 1, f: (r) => sgn(r[1].val) }, { hh: 'NTA per share' + pv('D'), num: 1, f: (r) => money(r[0], r[1].nta, r[0] === 'SHUR' ? 1 : 0) }, { hh: 'NTA change' + pv('D'), num: 1, f: (r) => sgn(r[1].ntaChg) }, { hh: 'P/NTA at today\'s price' + pv('D'), num: 1, f: (r) => x1(r[1].pnta, 2) }, { hh: 'LTV after' + pv('D'), num: 1, f: (r) => pct(r[1].ltv) }], out, null, 'tScen') +
      '<div class="chart" style="height:220px;margin-top:10px"><canvas id="cScen"></canvas></div>';
    vchart('cScen', 'bar', KEYS.map((k) => CO[k].short), [bar('NOI change %', out.map((r) => +(r[1].noi * 100).toFixed(1)), C.b6), bar('NTA change %', out.map((r) => +(r[1].ntaChg * 100).toFixed(1)), C.r9)], { yTitle: '%' });
    decorate(document.getElementById('scOut'));
  };
  d.querySelectorAll('input[type=range]').forEach((i) => i.oninput = upd);
  d.querySelectorAll('.sc-pre').forEach((b) => b.onclick = () => { SC = { ...SCP[b.dataset.p] }; ['occ', 'rent', 'cost', 'cap'].forEach((k) => document.getElementById('s_' + k).value = SC[k]); d.querySelectorAll('.sc-pre').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); upd(); });
  upd();
}
function viewLive(d) {
  const up = DATA.upcoming.filter((u) => u[0] >= DATA.today);
  d.innerHTML = T('Next up: Safestore\'s full-year results on 14 January, with its first NTA since April', 'Company and central-bank calendar, sector news and a live headline feed.', 'News & Calendar') +
    '<div class="cap">1. Upcoming events</div>' + tblX([{ h: 'Date', f: (u) => dmy(u[0]) }, { h: 'In', f: (u) => { const n = ageD(u[0]); return n == null ? '—' : -n + ' days'; } }, { h: 'Who', f: (u) => CO[u[1]] ? CO[u[1]].short : u[1] }, { hh: 'Event', html: 1, f: (u) => esc(u[2]) + pv(u[3]) }], up, null, 'tUp') +
    '<p class="src">Company announcements and central-bank calendars. Dates tagged E are estimated from last year\'s pattern; confirm on the investor-relations pages.</p>' +
    '<div class="cap">2. What moved the sector</div><div class="feed">' + DATA.news.map((n) => '<div class="it"><div class="d">' + dmy(n[0]) + ' · ' + esc(CO[n[1]] ? CO[n[1]].short : n[1]) + '</div><div class="h">' + lnk(n[3], n[2]) + '</div></div>').join('') + '</div>' +
    '<div class="cap">3. Live market headlines (Finnhub)</div><div id="fhBox" class="feed"><p class="note">Loading…</p></div><p class="src">Finnhub general market news, filtered for property, rates and European keywords when possible. Live prices for European listings are not available on Finnhub\'s free plan; prices on this dashboard are dated snapshots.</p>';
  fhNews();
}
const FH_BUILTIN = '__FH_KEY__';
function fhNews() {
  const box = document.getElementById('fhBox'); if (!box) return;
  const key = FH_BUILTIN.indexOf('__') === 0 ? '' : FH_BUILTIN;
  if (!key) { box.innerHTML = '<p class="note">No Finnhub key in this build.</p>'; return; }
  fetch('https://finnhub.io/api/v1/news?category=general&token=' + key).then((r) => r.json()).then((a) => {
    if (!Array.isArray(a)) throw 0;
    const kw = /storage|reit|property|real estate|ecb|bank of england|gilt|bund|europe|uk |britain|housing|mortgage|rate/i;
    const f = a.filter((n) => kw.test(n.headline + ' ' + n.summary)), list = (f.length >= 4 ? f : a).slice(0, 10);
    box.innerHTML = list.map((n) => '<div class="it"><div class="d">' + new Date(n.datetime * 1000).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' · ' + esc(n.source) + '</div><div class="h">' + lnk(n.url, n.headline) + '</div></div>').join('') || '<p class="note">No headlines right now.</p>';
  }).catch(() => { box.innerHTML = '<p class="note">Live headlines need an internet connection.</p>'; });
}
// ---------------------------------------------------------------- search
const gs = document.createElement('div'); gs.className = 'gsearch';
gs.innerHTML = '<input id="gq" type="search" autocomplete="off" placeholder="Search companies, countries, cities, figures" aria-label="Search the dashboard"><span class="kbd">/</span><div id="gres" role="listbox"></div>';
document.querySelector('.site-header .er').before(gs);
const gq = document.getElementById('gq'), gres = document.getElementById('gres');
const TABNAME = Object.assign(Object.fromEntries(TABS), { SHUR: 'Shurgard', SAFE: 'Safestore', BYG: 'Big Yellow' });
const norm = (s) => String(s || '').toLowerCase().replace(/[‐-―−]/g, '-').replace(/\s+/g, ' ').trim();
const SEL = 'h2, .cap, ol.find li, .tile, .callout, .card, tbody tr';
let IDX = null;
function buildIndex() {
  const E = [];
  TABS.forEach(([id, n]) => E.push({ k: 'Tab', l: n, s: '', tab: id, w: 40 }));
  const cities = {}; ST.forEach((r) => { if (!r.city) return; const key = r.city + '|' + r.cc; (cities[key] = cities[key] || []).push(r); });
  Object.entries(cities).forEach(([key, rs]) => { const by = {}; rs.forEach((r) => { by[r.b] = (by[r.b] || 0) + 1; }); E.push({ k: 'Stores', l: key.split('|')[0] + ' (' + key.split('|')[1] + ')', s: rs.length + ' mapped: ' + Object.entries(by).map(([b, n]) => (BRAND[b] || b) + ' ' + n).join(', '), tab: 'map', city: rs, w: 10 + Math.min(10, rs.length) }); });
  Object.keys(BRAND).forEach((b) => { const rs = ST.filter((r) => r.b === b); if (rs.length) E.push({ k: 'Stores', l: BRAND[b] + ' stores', s: rs.length + ' mapped', tab: 'map', city: rs, brand: b, w: 24 }); });
  KEYS.forEach((k) => E.push({ k: 'Company', l: CO[k].name + ' (' + k + ')', s: 'Price ' + money(k, CO[k].px, k === 'SHUR' ? 2 : 0) + ' · P/NTA ' + x1(CO[k].pnta, 2) + ' · ' + CO[k].lfl_lbl + ' ' + sgn(CO[k].lfl), tab: k, w: 36 }));
  DATA.geo.features.forEach((f) => { const c = COUNTRY[f.properties.iso]; E.push({ k: 'Country', l: f.properties.name, s: c ? fmt(c.space / 1e6, 2) + 'm sq m · ' + fmt(c.per1k) + ' sq m per 1,000 people · occupancy ' + pct(c.occ) + ' · rent €' + c.rent : 'Not in the FEDESSA survey', tab: 'map', iso: f.properties.iso, w: c ? 12 : 3 }); });
  const real = document.getElementById('doc'), y = window.scrollY, hold = document.createElement('div');
  hold.style.cssText = 'position:absolute;left:-99999px;top:0;width:1200px;visibility:hidden'; document.body.appendChild(hold);
  real.id = 'doc_real'; const tmp = document.createElement('div'); tmp.id = 'doc'; tmp.className = 'doc'; hold.appendChild(tmp);
  const sv = { ...SC };
  ROUTES.filter((id) => id !== 'map').forEach((id) => {
    try { if (KEYS.includes(id)) viewProfile(tmp, id); else ({ cov: viewCov, peers: viewPeers, comps: viewComps, land: viewPlayers, macro: viewMacro, live: () => {}, sources: viewSources })[id](tmp); } catch (e) {}
    if (id === 'live') { tmp.innerHTML = DATA.upcoming.map((u) => '<div class="callout">' + esc(dmy(u[0]) + ' · ' + u[2]) + '</div>').join('') + DATA.news.map((n) => '<div class="callout">' + esc(dmy(n[0]) + ' · ' + n[2]) + '</div>').join(''); }
    const tx = (n) => { const c = n.cloneNode(true); c.querySelectorAll('.pv, button, .tact').forEach((x) => x.remove()); c.querySelectorAll('*').forEach((x) => x.append(' ')); return c.textContent.replace(/\s+/g, ' ').trim(); };
    tmp.querySelectorAll(SEL).forEach((el) => {
      const raw = tx(el); if (!raw || raw.length < 3) return;
      let l = raw, s = '', k = 'Item', w = 7;
      if (el.tagName === 'TR') { const tds = [...el.children]; const ths = [...(el.closest('table').querySelectorAll('thead tr:last-child th'))].map(tx); l = tds.slice(0, 1).map(tx).join(''); s = tds.slice(1, 9).map((c, j) => (ths[j + 1] ? ths[j + 1] + ': ' : '') + tx(c)).join(' · '); k = 'Table row'; w = 6; }
      else if (el.tagName === 'H2' || el.classList.contains('cap') || el.tagName === 'H3') { k = 'Section'; w = 16; }
      else if (el.matches('ol.find li')) { const b = el.querySelector('b'); l = b ? tx(b) : raw; s = b ? raw.replace(l, '').trim() : ''; k = 'Finding'; w = 14; }
      else if (el.classList.contains('tile')) { l = [...el.children].map(tx).filter(Boolean).join(' · '); k = 'Figure'; w = 14; }
      else if (el.classList.contains('callout')) { k = 'Note'; l = raw.slice(0, 150); }
      E.push({ k, l: l.slice(0, 170), s: s.slice(0, 260), tab: id, key: norm(raw).slice(0, 60), w });
    });
  });
  SC = sv; hold.remove(); real.id = 'doc';
  if (state.tab !== 'map') { renderDoc(state.tab); window.scrollTo(0, y); }
  E.forEach((e) => { e.hl = norm(e.l); e.hs = norm(e.s); });
  return E;
}
function searchIdx(q) {
  const toks = norm(q).split(' ').filter(Boolean); if (!toks.length) return [];
  const out = [];
  IDX.forEach((e) => {
    const all = e.hl + ' ' + e.hs; if (!toks.every((t) => all.includes(t))) return;
    let sc = e.w; const nq = toks.join(' '), core = e.hl.replace(/ \([^)]*\)$/, '');
    if (e.hl === nq || core === nq) sc += e.k === 'Table row' ? 60 : 120; else if (e.hl.startsWith(nq)) sc += 80; else if (toks.every((t) => e.hl.includes(t))) sc += 45;
    out.push([sc - e.l.length / 60, e]);
  });
  const seen = new Set();
  return out.sort((a, b) => b[0] - a[0]).map((x) => x[1]).filter((e) => { const k = e.tab + '|' + e.hl + '|' + e.k; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 14);
}
const mark = (s, q) => { let h = esc(s); norm(q).split(' ').filter((t) => t.length > 1).forEach((t) => { h = h.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); }); return h; };
let gHits = [], gSel = 0;
function gRender() {
  const q = gq.value;
  if (!q.trim()) { gres.innerHTML = '<div class="gh">Try: <b>Amsterdam</b>, <b>Storebox</b>, <b>P/NTA</b>, <b>cap rate</b>, <b>Paris</b>, <b>Germany</b>, <b>RevPAF</b>, <b>gilt</b></div>'; gres.classList.add('on'); gHits = []; return; }
  if (!IDX) { gres.innerHTML = '<div class="gh">Indexing the dashboard…</div>'; gres.classList.add('on'); setTimeout(() => { IDX = buildIndex(); gRender(); }, 20); return; }
  gHits = searchIdx(q); gSel = 0;
  gres.innerHTML = gHits.length ? gHits.map((e, i) => '<div class="gr' + (i === gSel ? ' sel' : '') + '" data-i="' + i + '" role="option"><div class="gl">' + mark(e.l, q) + '</div><span class="gt">' + esc(e.k) + ' · ' + esc(TABNAME[e.tab] || '') + '</span>' + (e.s ? '<div class="gs">' + mark(e.s.length > 220 ? e.s.slice(0, 220) + '…' : e.s, q) + '</div>' : '') + '</div>').join('') : '<div class="gh">No match for "' + esc(q) + '". Try a shorter word, a company or a country.</div>';
  gres.classList.add('on');
  gres.querySelectorAll('.gr').forEach((r) => { r.onmousedown = (ev) => { ev.preventDefault(); gGo(gHits[+r.dataset.i]); }; });
}
function flash(el) { if (!el) return; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => el.classList.remove('hit'), 3000); }
function gGo(e) {
  if (!e) return; gres.classList.remove('on'); gq.blur();
  if (e.k === 'Tab') { showTab(e.tab); return; }
  if (e.tab === 'map') { showTab('map', () => { if (e.iso) { choro.eachLayer((l) => { if (l.feature.properties.iso === e.iso) map.fitBounds(l.getBounds(), { padding: [30, 30], maxZoom: 6 }); }); openCountry(e.iso, e.l); } else if (e.city) { if (e.brand) { state.grp.add(grpOf(e.brand)); drawStores(); } map.fitBounds(L.latLngBounds(e.city.map((r) => [r.lat, r.lon])).pad(0.25), { maxZoom: 13 }); if (e.city.length === 1) openStore(e.city[0]); } }); return; }
  showTab(e.tab, () => setTimeout(() => {
    const d = document.getElementById('doc');
    if (e.find) { const r = [...d.querySelectorAll('#tVal tbody tr')].find((x) => x.cells[0].textContent.trim() === e.find); return flash(r); }
    const el = [...d.querySelectorAll(SEL)].find((x) => norm(x.innerText || x.textContent).startsWith(e.key.slice(0, 40)));
    flash(el);
  }, 60));
}
gq.addEventListener('focus', gRender); gq.addEventListener('input', gRender);
gq.addEventListener('blur', () => setTimeout(() => gres.classList.remove('on'), 150));
gq.addEventListener('keydown', (ev) => {
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!gHits.length) return; gSel = (gSel + (ev.key === 'ArrowDown' ? 1 : -1) + gHits.length) % gHits.length; gres.querySelectorAll('.gr').forEach((r, i) => r.classList.toggle('sel', i === gSel)); }
  else if (ev.key === 'Enter') { ev.preventDefault(); gGo(gHits[gSel]); }
  else if (ev.key === 'Escape') { gq.value = ''; gres.classList.remove('on'); gq.blur(); }
});
document.addEventListener('keydown', (ev) => { if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) ) { ev.preventDefault(); gq.focus(); } });


// =====================================================================  start
KEYS.forEach(derive);
setBase(); styleChoro(); drawStores(); qbar();
const h0 = (location.hash.match(/#tab-(\w+)/) || [])[1];
showTab(ROUTES.includes(h0) ? h0 : 'map');
setTimeout(() => liveUpdate(), 400);
