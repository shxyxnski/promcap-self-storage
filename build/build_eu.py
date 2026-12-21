import os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
t = open(D + 'eu_template.html').read()
key = 'dbnlua1r01qpqmfl6tqgdbnlua1r01qpqmfl6tr0'
CLASSIC = os.environ.get('CLASSIC') == '1'   # original design, published at /classic/
PROTO = os.environ.get('PROTO') == '1' or (os.environ.get('PUBLIC') == '1' and not CLASSIC)   # current design (build/proto/), published at /
DEMO = os.environ.get('DEMO') == '1'   # optional preview build at /demo/; the phone layout itself is always included
js = ('window.__H0 = location.hash;\n' + open(D + 'eu.js').read() + '\n' + open(D + 'live.js').read() + '\n' + open(D + 'mobile.js').read()).replace("'__FH_KEY__'", "'" + key + "'").replace("'__AV_KEY__'", "'TCGRZCS946PU5MUU'")
import json, base64
if PROTO: js = js + '\n' + open(D + 'proto/post.js').read().replace('/*TOUR*/', open(D + 'proto/tour.js').read())
PUBLIC = os.environ.get('PUBLIC') == '1'   # public site: Quartr-derived transcripts are linked to Quartr instead of embedded (licence: internal research)
dd = json.load(open(D + 'eu_data.json'))
dd['files'] = {} if PUBLIC else {x[3]: base64.b64encode(open(D + x[3], 'rb').read()).decode() for k in dd['docs'] for x in dd['docs'][k] if x[3].startswith('docs/') and os.path.exists(D + x[3])}
data = json.dumps(dd, separators=(',', ':'), ensure_ascii=False).replace('</', '<\\/')
parts = {'__LEAFLET_CSS__': open(D + 'leaflet.css').read(), '__MC_CSS__': open(D + 'mc.css').read(), '__MC_JS__': open(D + 'mc.js').read(), '__PC7_CSS__': open(D + 'pc7.css').read(), '__EU_CSS__': open(D + 'eu.css').read() + '\n' + open(D + 'mobile.css').read(),
         '__LOGO__': open(D + 'logo.txt').read().strip(), '__LEAFLET_JS__': open(D + 'leaflet.js').read(), '__CHART_JS__': open(D + 'chart.js').read(),
         '__DATA__': data, '__EU_JS__': js}
if PROTO:
    b64 = lambda n: 'data:font/woff2;base64,' + base64.b64encode(open(D + 'proto/' + n, 'rb').read()).decode()
    parts['__EU_CSS__'] += '\n' + (open(D + 'proto/proto.css').read() + open(D + 'proto/tour.css').read()).replace('__GEIST__', b64('geist.woff2'))
    t = t.replace('<title>', "<script>try{if(localStorage.getItem('pcTheme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}</script>\n<title>", 1)
    parts['__CHART_JS__'] += '\n;' + open(D + 'proto/pre.js').read()
if CLASSIC: t = t.replace('<title>', '<meta name="robots" content="noindex">\n<title>', 1)
for k, v in parts.items():
    assert k in t, k
    t = t.replace(k, v)
out = (D + ('../classic/index.html' if CLASSIC else '../demo/index.html' if DEMO else '../index.html')) if PUBLIC else (D + ('demo.html' if DEMO else 'European Self Storage Monitor (PromCap).html'))
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w').write(t)
print(out, len(t))
