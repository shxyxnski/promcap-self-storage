// ---------------------------------------------------------------- phone layout (demo): bottom navigation, More sheet, map options sheet, table cards
(() => {
  const PHONE = window.matchMedia('(max-width: 719px)');
  const ico = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const IC = {
    cov: ico('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 13h3M8 16h6"/>'),
    peers: ico('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    map: ico('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    comps: ico('<path d="M3 17l5-6 4 4 8-9"/><path d="M15 6h5v5"/>'),
    more: ico('<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'),
    search: ico('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
    layers: ico('<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>')
  };
  const MAIN = [['cov', 'Coverage'], ['peers', 'Peers'], ['map', 'Map'], ['comps', 'Comps']];
  const MORE = [['land', 'Landscape', 'Ownership, footprint and private chains'], ['macro', 'Macro & Rates', 'Bond yields, policy rates, housing'], ['live', 'News & Calendar', 'Latest news and upcoming results'], ['sources', 'Sources', 'Where every number comes from']];

  // bottom bar
  const nav = document.createElement('nav'); nav.className = 'bnav'; nav.setAttribute('aria-label', 'Main');
  nav.innerHTML = MAIN.map(([id, l]) => '<button data-id="' + id + '">' + IC[id] + '<span>' + l + '</span></button>').join('') + '<button data-id="more">' + IC.more + '<span>More</span></button>';
  document.body.appendChild(nav);

  // More sheet (native dialog: focus and Escape handled by the browser)
  const more = document.createElement('dialog'); more.className = 'sheet'; more.setAttribute('aria-label', 'More sections');
  more.innerHTML = '<div class="sh-h"><b>More</b><button class="sh-x" aria-label="Close">✕</button></div><div class="body">' +
    MORE.map(([id, l, s]) => '<button class="sh-i" data-id="' + id + '"><b>' + l + '</b><span>' + s + '</span></button>').join('') +
    '<p class="sh-n">Prices: Yahoo Finance snapshot, topped up live. Tags: <span class="pv R">R</span> reported <span class="pv D">D</span> derived <span class="pv E">E</span> estimated <span class="pv A">A</span> assumed</p></div>';
  document.body.appendChild(more);
  const closeMore = () => { if (more.open) more.close(); };
  more.addEventListener('click', (e) => { if (e.target === more) closeMore(); const b = e.target.closest('.sh-i'); if (b) { closeMore(); showTab(b.dataset.id); } if (e.target.closest('.sh-x')) closeMore(); });
  nav.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id === 'more') { more.showModal(); return; } showTab(b.dataset.id); });

  // shorter title on the narrowest phones
  const h1 = document.querySelector('.titles h1'); h1.innerHTML = '<span class="hx">European </span>Self Storage Monitor';

  // search: an icon in the header opens the existing search box on its own row
  const hdr = document.querySelector('.site-header');
  const sbtn = document.createElement('button'); sbtn.className = 'sbtn'; sbtn.setAttribute('aria-label', 'Search'); sbtn.innerHTML = IC.search;
  hdr.appendChild(sbtn);
  sbtn.addEventListener('click', () => { const on = !hdr.classList.contains('searching'); hdr.classList.toggle('searching', on); if (on) setTimeout(() => document.getElementById('gq').focus(), 0); });
  document.getElementById('gq').addEventListener('blur', () => setTimeout(() => { if (!document.getElementById('gq').value) hdr.classList.remove('searching'); }, 200));

  // map options become a sheet on phones; the legend starts folded
  const tools = document.getElementById('maptools'), mw = document.getElementById('mapwrap');
  const obtn = document.createElement('button'); obtn.className = 'mopt'; obtn.innerHTML = IC.layers + '<span>Layers</span>'; mw.appendChild(obtn);
  const scrim = document.createElement('div'); scrim.className = 'scrim'; document.body.appendChild(scrim);
  const tclose = document.createElement('button'); tclose.className = 'sh-x tclose'; tclose.setAttribute('aria-label', 'Close'); tclose.textContent = '✕'; tools.prepend(tclose);
  const setTools = (on) => { tools.classList.toggle('open', on); scrim.classList.toggle('on', on); };
  obtn.addEventListener('click', () => setTools(true)); scrim.addEventListener('click', () => setTools(false)); tclose.addEventListener('click', () => setTools(false));
  const lui = document.getElementById('layerui'); lui.querySelector('.fh').addEventListener('click', () => { if (PHONE.matches) lui.classList.toggle('folded'); });

  // map KPIs go under the map on phones, so the map is the first thing on screen
  const strip = document.getElementById('strip'), mainEl = document.getElementById('main'), home = strip.previousElementSibling;
  const placeStrip = () => { if (PHONE.matches) { if (strip.previousElementSibling !== mainEl) mainEl.after(strip); lui.classList.add('folded'); } else if (strip.previousElementSibling !== home) { home.after(strip); lui.classList.remove('folded'); } };

  // header height drives the map height (100dvh minus the pinned bars)
  const appbar = document.querySelector('.appbar');
  new ResizeObserver(() => document.documentElement.style.setProperty('--appbar-h', appbar.offsetHeight + 'px')).observe(appbar);

  // wide tables: each cell carries its column name, used as the label when rows turn into cards
  const CARDS = ['tPeers', 'tVal', 'tScore', 'tCons', 'tScale', 'tPriv2', 'tDel', 'tPriv', 'tFoot'];
  const label = () => document.querySelectorAll('#doc table.t').forEach((t) => {
    if (!t.closest('.tw')) { const w = document.createElement('div'); w.className = 'tw'; t.parentNode.insertBefore(w, t); w.appendChild(t); }
    t.querySelectorAll('td a').forEach((a) => { if (a.textContent === 'link') { a.textContent = 'Source'; a.classList.add('srcl'); } });
    const hs = [...t.querySelectorAll('thead th')].map((th) => th.textContent.replace(/\s+/g, ' ').trim().replace(/ [RDEA]$/, ''));
    t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => { if (!td.hasAttribute('colspan') && hs[i]) td.setAttribute('data-label', hs[i]); }));
    t.classList.toggle('tcards', CARDS.includes(t.id));
    const box = t.closest('.tw'); if (box && !CARDS.includes(t.id)) { box.classList.add('tpin'); box.setAttribute('tabindex', '0'); box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Table, scrolls sideways'); }
  });

  // any re-render of the page (tab switch, live price refresh) gets the labels again
  let lt; new MutationObserver(() => { clearTimeout(lt); lt = setTimeout(label, 30); }).observe(document.getElementById('doc'), { childList: true });

  // keep the bottom bar in step with the page
  const _show = showTab;
  showTab = function (id, after) {
    _show(id, after); closeMore(); setTools(false);
    const top = ['SHUR', 'SAFE', 'BYG'].includes(id) ? 'cov' : id;
    nav.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === top || (b.dataset.id === 'more' && MORE.some((m) => m[0] === top)))));
    label();
    if (id === 'map') setTimeout(() => map.invalidateSize(), 60);
  };
  window.go = (id) => showTab(id);

  PHONE.addEventListener('change', () => { placeStrip(); setTools(false); setTimeout(() => map.invalidateSize(), 150); });
  placeStrip();
  // phones open on the coverage overview unless a link names a section
  const h = ((window.__H0 || '').match(/#tab-(\w+)/) || [])[1];
  if (!h && PHONE.matches) showTab('cov'); else showTab(state.tab || 'map');
})();
