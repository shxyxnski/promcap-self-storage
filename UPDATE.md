# Weekly update routine

Run from the repository root. Every change must keep a source in `build/build_data.py` (SOURCES list) and the provenance tags R/D/E/A.

1. New company documents (Quartr connector; company ids SHUR 15592, SAFE 13590, BYG 13586)
   - `list_events` since the last `TODAY` in `build/build_data.py`. For any new results, trading update or call:
     - add it to `DOCS[k]` (official PDF from the company IR site if reachable via web fetch, otherwise the Quartr document link; transcripts as Quartr event links, never the text),
     - update `CO[k]` / `EXTRA[k]` / `FOOT` / `LFL` figures from the document, `QUARTR` links, `UPCOMING`, `NEWS`.
   - The page carries no PromCap forecasts, ratings or opinions on the covered stocks. Do not add any.
   - IR pages: Shurgard https://www.shurgard.com/corporate/investors/reports-and-presentations ·
     Safestore https://corporate.safestore.com/investors/reports-and-presentations/ ·
     Big Yellow https://corporate.bigyellow.co.uk/investors/reports-and-presentations
2. News: web search for each covered name, the peers in `PEERS`/`PEERCAT`, European self-storage deals (take-privates, platform sales), ECB and Bank of England decisions. Add dated items with links to `NEWS`; add deals to `PRIVCAP` / `DELISTED` when confirmed.
3. Calendar: roll `UPCOMING` (drop past items, add newly announced dates; mark unconfirmed dates `E`).
4. Prices and consensus update themselves: the GitHub Action `.github/workflows/live-prices.yml` writes delayed Yahoo quotes, daily closes, today's intraday prices and (after the close) analyst consensus to `live.json` on the `live-data` branch every 15 minutes in trading hours (one long run per day that refreshes itself; a weekday-morning Claude scheduled task starts it, because GitHub's own schedule runs hours late); the page reads it on load and every 5 minutes. The same file is also committed to `main` as `/live.json` (for networks that block GitHub's raw address), so always `git pull --rebase` before pushing. Do not edit `live.json` or the `live-data` branch. Check the Action is still running (latest `live.json` under a day old on weekdays); if it has failed, say so in the summary. The snapshot values in `build/build_data.py` are only the fallback.
5. Set `TODAY` to the run date. Build and check:
   ```
   cd build && python3 build_data.py && PUBLIC=1 python3 build_eu.py && PUBLIC=1 CLASSIC=1 python3 build_eu.py && node -e "1"
   ```
   Open `index.html` headless if possible and confirm no page errors.
6. Pull first (`git pull --rebase`), then commit with a message listing what changed (e.g. "Weekly update 28 Dec 2026: Safestore FY26 results, 3 news items") and push to `main`. GitHub Pages republishes in about a minute.
7. If nothing changed, do not commit.

## Map: Big Yellow stores still to locate (as of 21 Dec 2026)
84 of 115 Big Yellow/Armadillo stores are on the map. Each week, fetch at most 5 of the store pages below on bigyellow.co.uk (one page every 20 s or more; the coordinates are in the page's JSON-LD) and add them to build/stores_byg.txt as `Y|lat|lon|GB|city|postcode|Big Yellow <name>`. If the site serves a bot-check page, stop for the week. Never try to get around it.
Missing: tolworth, hayes, queensbury, daventry, derby, grimsby, chelmsford, luton, peterborough, gateshead, newcastle, stockton-central, stockton-south, liverpool-aintree, liverpool-bootle, liverpool-edge-lane, liverpool-south, macclesfield, morecambe, warrington, aberdeen, dundee, bracknell, epsom, gloucester, swindon, stoke, hull, sheffield-parkway, sheffield-west-bar. Also find the Armadillo stores (armadillostorage.co.uk), since only 5 of 24 are mapped.
Safestore stores come from the brands' own store finders (build/stores_safe_eu.txt). Recheck them once a quarter for new openings.

## Two designs, one data set
- `/` is the current design (build/proto/ on top of the shared views). Build: `PUBLIC=1 python3 build_eu.py`.
- `/classic/` is the original design. Build: `PUBLIC=1 CLASSIC=1 python3 build_eu.py`.
Always run both after changing data or code, and commit index.html and classic/index.html together, so the figures never differ. `/prototype/` only forwards to `/`.

## Address
The site is served at https://selfstorage.shakerishayan.com. Never delete the CNAME file in the repo root: it holds that address.

## First-visit tour
The tour (build/proto/tour.js) points at real elements of the page. If a section it names is moved or renamed, update the matching stop. Its freshness table must stay true: if the update schedule changes, change that text too. Open `/?tour` to replay it.
