"""Fetch delayed quotes, recent daily closes, today's intraday prices and analyst stats from Yahoo Finance
for the European Self Storage Monitor. Runs in GitHub Actions; output is read by the page (live.json)."""
import json, os, sys, datetime as dt, math
import yfinance as yf

COVERED = ['SHUR.BR', 'SAFE.L', 'BYG.L']
OTHERS = ['IPRP.AS', '^STOXX', '^FTMC', 'GBPEUR=X', 'SSS.JO', 'CITYVA.HE', 'SRE.L', 'REN.MC', 'MONT.BR', 'WDP.BR', 'SGRO.L']
prev = json.load(open(sys.argv[1])) if os.path.exists(sys.argv[1]) else {}
out = {'asof': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), 'src': 'Yahoo Finance via GitHub Actions',
       'q': {}, 'd': {}, 'i': {}, 's': prev.get('s', {}), 's_asof': prev.get('s_asof')}
num = lambda v: None if v is None or (isinstance(v, float) and math.isnan(v)) else round(float(v), 6)

for sym in COVERED + OTHERS:
    try:
        t = yf.Ticker(sym)
        h = t.history(period='1mo', interval='1d', auto_adjust=False)
        rows = [[i.strftime('%Y-%m-%d'), round(float(c), 4)] for i, c in h['Close'].dropna().items()]
        if rows: out['d'][sym] = rows
        fi = t.fast_info
        out['q'][sym] = {'p': num(fi.get('lastPrice')), 'pc': num(fi.get('previousClose')), 'cur': fi.get('currency'),
                         'lo52': num(fi.get('yearLow')), 'hi52': num(fi.get('yearHigh')), 'mcap': num(fi.get('marketCap'))}
        if sym in COVERED + ['IPRP.AS']:
            m = t.history(period='1d', interval='5m', auto_adjust=False)
            out['i'][sym] = [[int(i.timestamp()), round(float(c), 4)] for i, c in m['Close'].dropna().items()]
    except Exception as e:
        print('price fail', sym, e)
        if sym in prev.get('d', {}): out['d'][sym] = prev['d'][sym]

if os.environ.get('STATS') == 'true':
    for sym in COVERED + OTHERS[4:]:
        try:
            t = yf.Ticker(sym); info = t.info or {}
            s = {k: num(info.get(k)) for k in ['targetMeanPrice', 'targetMedianPrice', 'targetHighPrice', 'targetLowPrice', 'numberOfAnalystOpinions', 'recommendationMean',
                                              'fiftyDayAverage', 'twoHundredDayAverage', 'beta', 'heldPercentInstitutions', 'heldPercentInsiders', 'dividendYield',
                                              'forwardPE', 'trailingPE', 'enterpriseToEbitda', 'enterpriseValue', 'marketCap', 'revenueGrowth', 'ebitdaMargins']}
            if s.get('dividendYield') and s['dividendYield'] > 0.3: s['dividendYield'] /= 100   # Yahoo sometimes returns percent
            if sym in COVERED:
                try:
                    r = t.recommendations
                    r0 = r[r['period'] == '0m'].iloc[0]
                    s['rec'] = [int(r0[c]) for c in ['strongBuy', 'buy', 'hold', 'sell', 'strongSell']]
                except Exception as e: print('rec fail', sym, e)
                try:
                    ee = t.earnings_estimate; tr = t.eps_trend
                    for row, key in [('0y', 'eps0'), ('+1y', 'eps1')]:
                        s[key] = [num(ee.loc[row, 'avg']), num(ee.loc[row, 'low']), num(ee.loc[row, 'high']), int(ee.loc[row, 'numberOfAnalysts']), num(tr.loc[row, '90daysAgo'])]
                except Exception as e: print('eps fail', sym, e)
            out['s'][sym] = s
        except Exception as e:
            print('stats fail', sym, e)
    out['s_asof'] = out['asof']

json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'))
print('ok', len(out['q']), 'quotes,', sum(len(v) for v in out['i'].values()), 'intraday points, stats as of', out['s_asof'])
if not out['d']: sys.exit('no prices fetched')
