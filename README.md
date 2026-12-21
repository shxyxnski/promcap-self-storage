# European Self Storage Monitor (Prometheus Capital)

Live dashboard: https://shxyxnski.github.io/promcap-self-storage/

Equity-research monitor for European listed self storage: Shurgard, Safestore and Big Yellow (Falcore coverage), listed peers, indirect and adjacent names, store map, macro and rates.

- `index.html` is the published page (one self-contained file, built from `build/`).
- `build/` holds the data and code. `UPDATE.md` is the weekly update routine.

Prices, day moves, intraday charts, market-driven ratios (P/NTA, yield, market cap) and analyst consensus update automatically from Yahoo Finance (delayed about 15 minutes) via a GitHub Action every 15 minutes in trading hours. Company fundamentals (NTA, occupancy, LTV, results) are refreshed by the weekly update. Quartr-derived transcripts are not stored here (licensed for internal research); the page links to Quartr instead.

For internal research use. Not investment advice.
