import os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
t = open(D + 'eu_template.html').read()
key = 'dbnlua1r01qpqmfl6tqgdbnlua1r01qpqmfl6tr0'
js = open(D + 'eu.js').read().replace("'__FH_KEY__'", "'" + key + "'").replace("'__AV_KEY__'", "'TCGRZCS946PU5MUU'")
import json, base64
PUBLIC = os.environ.get('PUBLIC') == '1'   # public site: Quartr-derived transcripts are linked to Quartr instead of embedded (licence: internal research)
dd = json.load(open(D + 'eu_data.json'))
dd['files'] = {} if PUBLIC else {x[3]: base64.b64encode(open(D + x[3], 'rb').read()).decode() for k in dd['docs'] for x in dd['docs'][k] if x[3].startswith('docs/') and os.path.exists(D + x[3])}
data = json.dumps(dd, separators=(',', ':'), ensure_ascii=False).replace('</', '<\\/')
parts = {'__LEAFLET_CSS__': open(D + 'leaflet.css').read(), '__MC_CSS__': open(D + 'mc.css').read(), '__MC_JS__': open(D + 'mc.js').read(), '__PC7_CSS__': open(D + 'pc7.css').read(), '__EU_CSS__': open(D + 'eu.css').read(),
         '__LOGO__': open(D + 'logo.txt').read().strip(), '__LEAFLET_JS__': open(D + 'leaflet.js').read(), '__CHART_JS__': open(D + 'chart.js').read(),
         '__DATA__': data, '__EU_JS__': js}
for k, v in parts.items():
    assert k in t, k
    t = t.replace(k, v)
out = (D + '../index.html') if PUBLIC else (D + 'European Self Storage Monitor (PromCap).html')
open(out, 'w').write(t)
print(out, len(t))
