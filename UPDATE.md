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
4. Prices and consensus: only if reachable. Live prices already top up in the page. Yahoo consensus (`CONS`, `PEERS`) needs a browser on the owner's laptop; if not available, leave as is and keep its as-of date honest.
5. Set `TODAY` to the run date. Build and check:
   ```
   cd build && python3 build_data.py && PUBLIC=1 python3 build_eu.py && node -e "1"
   ```
   Open `index.html` headless if possible and confirm no page errors.
6. Commit with a message listing what changed (e.g. "Weekly update 28 Dec 2026: Safestore FY26 results, 3 news items") and push to `main`. GitHub Pages republishes in about a minute.
7. If nothing changed, do not commit.
