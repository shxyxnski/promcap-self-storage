"""Builds eu_data.json for the European Self Storage Monitor. Every number carries a source; see SOURCES at the bottom."""
import json

TODAY = '2026-12-28'
FX = {'GBPEUR': 1.1964, 'asof': '2026-12-15', 'src': 'Currency.Wiki mid-rate, 15 Dec 2026 (EUR/GBP 0.8358)'}

# ---------------------------------------------------------------- country shapes (Natural Earth 1:50m, public domain)
ne = json.load(open('ne50.geojson'))
KEEP = {'GBR','IRL','FRA','BEL','NLD','LUX','DEU','DNK','NOR','SWE','FIN','ISL','ESP','PRT','ITA','CHE','AUT','POL','CZE','SVK','HUN','SVN','HRV','BIH','SRB','MNE','MKD','ALB','GRC','BGR','ROU','MDA','UKR','BLR','LTU','LVA','EST','CYP','MLT','KOS','AND','LIE','MCO','SMR'}
def rnd(c):
    if isinstance(c[0], (int, float)): return [round(c[0], 2), round(c[1], 2)]
    return [rnd(x) for x in c]
def dedupe(ring):
    out = []
    for p in ring:
        if not out or out[-1] != p: out.append(p)
    return out
def clean(geom):
    if geom['type'] == 'Polygon':
        polys = [geom['coordinates']]
    else:
        polys = geom['coordinates']
    keep = []
    for poly in polys:
        rings = [dedupe(rnd(r)) for r in poly]
        if len(rings[0]) < 4: continue
        # drop overseas territories far outside Europe (French Guiana, Réunion, Canaries kept, Svalbard kept)
        xs = [p[0] for p in rings[0]]; ys = [p[1] for p in rings[0]]
        if min(ys) < 27 or max(xs) < -32 or min(xs) > 45: continue
        keep.append(rings)
    return {'type': 'MultiPolygon', 'coordinates': keep}
feats = []
for f in ne['features']:
    p = f['properties']; a3 = p.get('ADM0_A3')
    if a3 not in KEEP: continue
    feats.append({'type': 'Feature', 'properties': {'iso': p.get('ISO_A2') if p.get('ISO_A2') not in (None, '-99') else a3[:2], 'a3': a3, 'name': p['NAME']}, 'geometry': clean(f['geometry'])})
# fix ISO for France/Norway which NE marks -99
for f in feats:
    if f['properties']['a3'] == 'FRA': f['properties']['iso'] = 'FR'
    if f['properties']['a3'] == 'NOR': f['properties']['iso'] = 'NO'
    if f['properties']['a3'] == 'GBR': f['properties']['iso'] = 'GB'
    if f['properties']['a3'] == 'KOS': f['properties']['iso'] = 'XK'
geo = {'type': 'FeatureCollection', 'features': feats}

# ---------------------------------------------------------------- FEDESSA / CBRE European Self Storage Annual Industry Report 2025 (survey at 31 Mar 2025)
# space sq m, occupancy, average net rent EUR/sqm/yr ex VAT. Population: Eurostat/ONS 1 Jan 2025, rounded (E).
FED = {
 'SE': ('Sweden', 530000, 0.874, 217, 10.59), 'IE': ('Ireland', 210000, 0.805, 321, 5.46), 'FR': ('France', 2690000, 0.802, 294, 68.6),
 'NO': ('Norway', 365000, 0.733, 269, 5.59), 'GB': ('United Kingdom', 6093139, 0.751, 375, 69.3), 'CH': ('Switzerland', 200000, 0.756, 510, 9.05),
 'PT': ('Portugal', 140000, 0.727, 207, 10.75), 'ES': ('Spain', 2000000, 0.773, 304, 49.1), 'BE': ('Belgium', 260000, 0.884, 235, 11.88),
 'PL': ('Poland', 225000, 0.781, 182, 36.5), 'FI': ('Finland', 220000, 0.749, 286, 5.63), 'AT': ('Austria', 346000, 0.737, 326, 9.2),
 'DK': ('Denmark', 340000, 0.893, 316, 5.99), 'DE': ('Germany', 2394734, 0.750, 292, 83.5), 'RO': ('Romania', 60000, 0.783, 136, 19.0),
 'NL': ('Netherlands', 1240000, 0.853, 243, 18.04), 'IT': ('Italy', 190000, 0.814, 265, 58.9)}
countries = []
for iso, (n, sp, occ, rent, pop) in FED.items():
    countries.append({'iso': iso, 'name': n, 'space': sp, 'occ': occ, 'rent': rent, 'pop': pop, 'per1k': round(sp / (pop * 1000), 1)})

# ---------------------------------------------------------------- listed operator footprint by country
FOOT = {
 'SHUR': {'GB': {'rev': 29.9, 'stores': 78, 'g': 0.058, 'lfl': 0.038, 'ss_g': 0.008, 'ss_occ': 0.874, 'occ_chg': 0.005, 'rent': 369.9, 'rent_g': -0.002},
          'NL': {'rev': 24.3, 'stores': 71, 'g': 0.045, 'lfl': 0.035, 'ss_g': 0.024, 'ss_occ': 0.906, 'occ_chg': 0.004, 'rent': 266.2, 'rent_g': 0.018},
          'FR': {'rev': 23.5, 'stores': 70, 'g': 0.008, 'lfl': 0.002, 'ss_g': 0.000, 'ss_occ': 0.896, 'occ_chg': 0.010, 'rent': 273.1, 'rent_g': -0.017},
          'DE': {'rev': 15.4, 'stores': 47, 'g': 0.066, 'lfl': 0.051, 'ss_g': 0.023, 'ss_occ': 0.877, 'occ_chg': 0.013, 'rent': 296.8, 'rent_g': 0.006},
          'SE': {'rev': 13.7, 'stores': 41, 'g': 0.072, 'lfl': 0.055, 'ss_g': 0.055, 'ss_occ': 0.918, 'occ_chg': 0.008, 'rent': 264.6, 'rent_g': 0.038},
          'BE': {'rev': 7.4, 'stores': 21, 'g': -0.005, 'lfl': -0.005, 'ss_g': -0.005, 'ss_occ': 0.911, 'occ_chg': -0.006, 'rent': 243.8, 'rent_g': -0.005},
          'DK': {'rev': 4.5, 'stores': 10, 'g': 0.048, 'lfl': 0.048, 'ss_g': 0.048, 'ss_occ': 0.925, 'occ_chg': 0.007, 'rent': 325.4, 'rent_g': 0.045}},
 'SAFE': {'GB': {'stores': 144, 'note': '83 in London and the South East'}, 'FR': {'stores': 36, 'note': 'Paris region'}, 'ES': {'stores': 17},
          'NL': {'stores': 15}, 'BE': {'stores': 7}, 'DE': {'stores': 10, 'note': 'joint venture with Carlyle; store finder lists 11 (Bonn added since)'}, 'IT': {'stores': 12, 'note': 'joint venture with Nuveen'}},
 'BYG': {'GB': {'stores': 115, 'note': '91 Big Yellow + 24 Armadillo; about 75% of stores by revenue in London and its commuter towns'}},
 'CITY': {'FI': {'stores': 100, 'note': 'approximately 100 facilities at end-2025'}}}

# ---------------------------------------------------------------- companies
CO = {
 'SHUR': dict(name='Shurgard Self Storage', short='Shurgard', tk='SHUR', exch='Euronext Brussels', cur='EUR', px=24.60, px_date='2026-12-19', shares=100.972323,
              nta=53.6, nta_date='2026-09-30', nd=1779, nd_date='2026-09-30', prop=7268, ltv=0.243, ndebitda=6.7,
              eps=1.66, eps_lbl='FY26 adj. EPRA EPS guidance midpoint (€1.64–1.68)', dps=1.17, ebitda=265.5, ebitda_lbl='FY26 underlying EBITDA guidance midpoint (€263–268m)',
              noi=294.6, noi_lbl='FY25 NOI', cap=0.051, cap_date='2025-12-31', lo52=21.15, hi52=32.90,
              stores=338, area='1.76m sqm rentable', countries='UK, NL, FR, DE, SE, BE, DK', fy='Dec',
              lfl=0.018, lfl_lbl='Same-store revenue, Q3-26 (CER)', occ=0.898, occ_lbl='Same-store average occupancy, Q3-26', rentg=0.007, rentg_lbl='Same-store in-place rent, Q3-26',
              guide='FY26 (cut in Aug, reiterated 11 Nov): revenue +3.5–4.5% CER, EBITDA €263–268m, adj. EPRA EPS €1.64–1.68; pipeline 151,700 sqm / €385m to 2028', next='FY2026 results, 4 Mar 2027 (Yahoo; unconfirmed)'),
 'SAFE': dict(name='Safestore Holdings', short='Safestore', tk='SAFE', exch='London Stock Exchange', cur='GBp', px=556.0, px_date='2026-12-19', shares=218.4905,
              nta=1120, nta_date='2026-04-30', nd=1100.8, nd_date='2026-04-30', prop=3500, ltv=0.291, ndebitda=None,
              eps=40.4, eps_lbl='FY26 adj. diluted EPRA EPS, company-compiled consensus (39.6–41.6p)', dps=30.7, ebitda=137.0, ebitda_lbl='FY25 underlying EBITDA (before leasehold costs)',
              noi=None, noi_lbl='', cap=None, cap_date=None, lo52=487, hi52=837,
              stores=219, area='9.69m sq ft MLA', countries='UK, FR (Paris), ES, NL, BE, DE (JV), IT (JV)', fy='Oct',
              lfl=0.007, lfl_lbl='Like-for-like revenue, Q4-26 (CER)', occ=0.781, occ_lbl='LFL closing occupancy, 31 Oct 2026', rentg=0.016, rentg_lbl='LFL average storage rate, Q4-26 (CER)',
              guide='FY26 adj. diluted EPRA EPS in line with consensus of 40.4p', next='FY2026 results, 14 Jan 2027'),
 'BYG': dict(name='Big Yellow Group', short='Big Yellow', tk='BYG', exch='London Stock Exchange', cur='GBp', px=914.0, px_date='2026-12-18', shares=196.059174,
             nta=1176.1, nta_date='2026-09-30', nd=478.7, nd_date='2026-09-30', prop=2690, ltv=0.17, ndebitda=3.5,
             eps=59.0, eps_lbl='FY26 (Mar-26) adjusted EPS, reported', dps=47.2, ebitda=None, ebitda_lbl='', noi=146.5, noi_lbl='FY26 store EBITDA (≈ NOI)',
             cap=0.057, cap_date='2026-09-30', lo52=790, hi52=1084,
             stores=115, area='6.87m sq ft MLA', countries='UK only', fy='Mar',
             lfl=0.03, lfl_lbl='Like-for-like store revenue, H1 FY27', occ=0.777, occ_lbl='LFL closing occupancy, 30 Sep 2026', rentg=0.03, rentg_lbl='Average achieved net rent, H1 FY27',
             guide='LFL operating costs +2–3% FY27; property rates +8.5% in 2027; supply expected to slow', next='Q3 trading update, Jan 2027 (est.); ex-dividend 31 Dec 2026')}
# derived: BYG EBITDA = net debt / (net debt / EBITDA)
CO['BYG']['ebitda'] = round(CO['BYG']['nd'] / CO['BYG']['ndebitda'], 1); CO['BYG']['ebitda_lbl'] = 'Derived: net debt £478.7m ÷ 3.5x'
CO['SAFE']['ndebitda'] = round(CO['SAFE']['nd'] / CO['SAFE']['ebitda'], 1)
for k, c in CO.items():
    unit = 1.0 if c['cur'] == 'EUR' else 0.01  # pence -> pounds
    c['mcap'] = round(c['px'] * unit * c['shares'], 1)           # m, local currency (EUR or GBP)
    c['ev'] = round(c['mcap'] + c['nd'], 1)
    c['pnta'] = round(c['px'] / c['nta'], 3)
    c['pe'] = round(c['px'] / c['eps'], 1)
    c['yld'] = round(c['dps'] / c['px'], 4)
    c['payout'] = round(c['dps'] / c['eps'], 3)
    c['ebitda_y'] = round(c['ebitda'] / c['ev'], 4) if c['ebitda'] else None
    c['noi_y'] = round(c['noi'] / c['ev'], 4) if c['noi'] else None
    fx = 1.0 if c['cur'] == 'EUR' else FX['GBPEUR']
    c['mcap_eur'] = round(c['mcap'] * fx, 0); c['ev_eur'] = round(c['ev'] * fx, 0)

# LFL / same-store revenue growth by reporting period (period end), as reported
LFL = [
 ['SHUR', '2026-03-31', 'Q1-26', 0.012], ['SHUR', '2026-06-30', 'Q2-26', 0.015], ['SHUR', '2026-09-30', 'Q3-26', 0.018],
 ['SAFE', '2025-10-31', 'Q4-25', 0.033], ['SAFE', '2026-04-30', 'H1-26', 0.035], ['SAFE', '2026-07-31', 'Q3-26', 0.019], ['SAFE', '2026-10-31', 'Q4-26', 0.007],
 ['BYG', '2025-09-30', 'H1 FY26', 0.02], ['BYG', '2026-03-31', 'FY26', 0.02], ['BYG', '2026-09-30', 'H1 FY27', 0.03]]

SAFE_MKT = [  # Safestore Q4-26 (Aug–Oct 2026)
 {'m': 'UK', 'lfl': 0.005, 'occ': 0.770, 'occ_lfl': 0.783, 'rate': '£32.20', 'rate_g': 0.021, 'revpaf_g': -0.010, 'stores': 144},
 {'m': 'Paris', 'lfl': -0.039, 'occ': 0.765, 'occ_lfl': 0.809, 'rate': '€39.88', 'rate_g': -0.035, 'revpaf_g': -0.111, 'stores': 36},
 {'m': 'Expansion (ES, NL, BE, DE, IT)', 'lfl': 0.120, 'occ': 0.721, 'occ_lfl': 0.738, 'rate': '€24.52', 'rate_g': 0.012, 'revpaf_g': 0.140, 'stores': 61}]

# ---------------------------------------------------------------- macro
# Policy rates by month (effective level). 2025 path: ECB and BoE published decisions; 2026: Dec-26 press releases.
months = ['2025-%02d' % m for m in range(1, 13)] + ['2026-%02d' % m for m in range(1, 13)]
def ecb(m):
    steps = [('2025-01', 3.00), ('2025-02', 2.75), ('2025-03', 2.50), ('2025-04', 2.25), ('2025-06', 2.00), ('2026-06', 2.25), ('2026-09', 2.50), ('2026-12', 2.75)]
    v = None
    for k, x in steps:
        if m >= k: v = x
    return v
def boe(m):
    steps = [('2025-01', 4.75), ('2025-02', 4.50), ('2025-05', 4.25), ('2025-08', 4.00), ('2025-12', 3.75), ('2026-11', 4.00)]
    v = None
    for k, x in steps:
        if m >= k: v = x
    return v
RATES = [[m, ecb(m), boe(m)] for m in months]
MACRO = {
 'ecb': 2.75, 'ecb_note': 'Deposit rate; raised 25bp on 17 Dec 2026 (third hike of 2026), effective 23 Dec',
 'boe': 4.00, 'boe_note': 'Bank Rate; held 5–4 on 17 Dec 2026 after a hike on 5 Nov; next decision 4 Feb 2027',
 'bund': 3.35, 'bund_note': '10-year Bund, around 3.3–3.4% mid-Nov 2026 (Trading Economics); highest since 2011',
 'gilt': 5.35, 'gilt_note': '10-year gilt, above 5.35% on 16 Nov 2026; 19-year high of 5.51% on 8 Oct 2026 (Trading Economics)',
 'hicp': 3.7, 'hicp_note': 'Euro area inflation, Nov 2026 (Eurostat)',
 'uk_tx': 92310, 'uk_tx_g': -0.08, 'uk_tx_note': 'UK residential transactions, Oct 2026, seasonally adjusted (HMRC)',
 'eu_storage': {'stores': 10571, 'space_m': 17.7, 'occ_2026': 0.765, 'ancillary_2026': 0.152, 'rent_ex_uk_2026': -0.008},
 'per_cap_sqft': {'US': 7.0, 'UK': 0.94, 'Europe': 0.3},
 'flats': {'EU, all': 0.48, 'EU, cities': 0.73, 'Spain': 0.653, 'Greece': 0.598, 'Ireland (houses: 90%)': 0.10}}

UPCOMING = [
 ['2026-12-31', 'BYG', 'Big Yellow ex-dividend (23.8p interim)', 'R'],
 ['2027-01-14', 'SAFE', 'Safestore FY2026 results (year to 31 Oct), first NTA since Apr', 'R'],
 ['2027-01-20', 'BYG', 'Big Yellow Q3 trading update (date estimated from Jan-26 pattern)', 'E'],
 ['2027-01-28', 'BYG', 'Big Yellow interim dividend paid', 'R'],
 ['2027-02-04', 'BoE', 'Bank of England rate decision', 'R'],
 ['2027-03-04', 'SHUR', 'Shurgard FY2026 results and year-end valuation (Yahoo calendar; unconfirmed)', 'E'],
 ['2027-05-17', 'BYG', 'Big Yellow FY2027 results (Yahoo calendar; unconfirmed)', 'E']]

NEWS = [
 ['2026-12-22', 'Peers', 'Cityvarasto buys Helsinki Varastot (M2 Self Storage, about 725 m² in Ullanlinna), its 13th acquisition of 2026', 'https://www.placera.se/pressmeddelanden/cityvarasto-cityvarasto-has-acquired-helsinki-varastot-in-ullanlinna-20261222'],
 ['2026-12-18', 'BYG', 'Ancora (more than 4%) threatens to requisition an EGM to push the Big Yellow board to engage with bidders (Sky News)', 'https://hedgeweek.com/news/ancora-threatens-egm-over-big-yellow-boards-approach-to-takeover-interest'],
 ['2026-12-17', 'Rates', 'ECB raises deposit rate to 2.75%, third hike of 2026', 'https://stockanalysis.com/news/ecb-raises-rates-december-2026/'],
 ['2026-12-17', 'Deals', 'Spectrum Storage Group (Storebox UK, Lovespace; backed by Oakglen) buys Boxx Storage and Make Space: nine UK sites, 260,000 sq ft, taking it to 38', 'https://www.insideselfstorage.com/acquisitions-buying/spectrum-storage-group-acquires-boxx-storage-and-make-space-self-storage-in-the-uk'],
 ['2026-12-17', 'Rates', 'Bank of England holds at 4% on a 5–4 vote; four members wanted a hike', 'https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2026/december-2026?type=content'],
 ['2026-12-14', 'Brokers', 'KBC Securities and Van Lanschot Kempen launch Falcore, their 50/50 equities joint venture', 'https://www.ideal-investisseur.fr/en/stock-news/kbc-securities-and-van-lanschot-kempen-launch-falcore-their-joint-equities-brokerage-company/31642.html'],
 ['2026-11-26', 'SAFE', 'Safestore Q4: revenue +2.9% CER, LFL +0.7%; Paris LFL −3.9%, expansion markets +12.0%', 'https://www.proactiveinvestors.com/companies/news/1102490'],
 ['2026-11-17', 'Sector', 'FEDESSA/CBRE 2026 report: European occupancy 76.5%, rents ex-UK −0.8%, transactions doubled', 'https://www.insideselfstorage.com/associations/fedessa-cbre-release-15th-annual-report-on-the-state-of-the-self-storage-industry-in-europe'],
 ['2026-11-16', 'BYG', 'Big Yellow H1: LFL revenue +3%; £272m revaluation loss as exit cap rate moves to 5.7%; NTA −10%', 'https://shareprices.com/rns/interim-results-nz6iypf7efy1psd/'],
 ['2026-11-11', 'SHUR', 'Shurgard Q3: revenue +4.3% CER, same-store +1.8%; reiterates cut FY26 guidance', 'https://web.quartr.com/m/documents/3689873'],
 ['2026-10-15', 'BYG', 'Activists Ancora and Irenic (about 4% each) push Big Yellow to explore a sale', 'https://www.insideselfstorage.com/facility-operators/uk-self-storage-operator-big-yellow-to-explore-all-options-after-getting-pressure-to-sell-from-activist-investors'],
 ['2026-08-12', 'SHUR', 'Shurgard H1 misses; FY26 guidance cut; KBC Securities moves to Hold', 'https://www.bolero.be/nl/analyse-en-inzicht/blog/kbc-securities-verlaagt-koersdoel-van-shurgard-dat-van-kopen-naar-houden-gaat'],
 ['2025-12-04', 'BYG', 'Big Yellow ends takeover talks with Blackstone', 'https://www.investments.halifax.co.uk/research-centre/news-centre/article/?id=21330517&type=bsm']]

BYG_PX = [['2026-09-17', 835.0], ['2026-09-24', 822.0], ['2026-10-01', 798.0], ['2026-10-08', 795.5], ['2026-10-15', 884.5], ['2026-10-22', 908.5], ['2026-10-29', 925.0],
          ['2026-11-05', 967.5], ['2026-11-12', 938.0], ['2026-11-18', 924.5], ['2026-11-25', 900.0], ['2026-12-02', 910.0], ['2026-12-09', 909.0], ['2026-12-16', 891.0], ['2026-12-18', 914.0]]

# Quartr primary documents (deep links into the user's Quartr account)
QUARTR = {
 'SHUR_Q3': 'https://web.quartr.com/m/documents/3689873', 'SHUR_Q3_cty': 'https://web.quartr.com/m/sources/s46633637492', 'SHUR_Q3_bs': 'https://web.quartr.com/m/sources/s45051599341',
 'SHUR_H1': 'https://web.quartr.com/m/documents/3696937', 'SHUR_FY25': 'https://web.quartr.com/m/documents/2931715', 'SHUR_CO': 'https://web.quartr.com/m/companies/15592',
 'SAFE_Q4': 'https://web.quartr.com/m/documents/4382552', 'SAFE_Q4_p1': 'https://web.quartr.com/m/sources/s56888925617', 'SAFE_H1': 'https://web.quartr.com/m/documents/3552920', 'SAFE_ID': 'https://web.quartr.com/m/documents/4315498', 'SAFE_CO': 'https://web.quartr.com/m/companies/13590',
 'BYG_H1': 'https://web.quartr.com/m/documents/3692699', 'BYG_H1_occ': 'https://web.quartr.com/m/sources/s75438754736', 'BYG_FY26': 'https://web.quartr.com/m/documents/3664462', 'BYG_CO': 'https://web.quartr.com/m/companies/13586'}
# extra company detail pulled from Quartr documents
EXTRA = {
 'SHUR': {'same_stores': 275, 'non_same': 63, 'ns_occ': 0.676, 'allstore_occ': 0.854, 'allstore_rent': 279.0, 'rev_q3': 118.7, 'rev_g_q3': 0.043, 'lfl_q3': 0.031, 'pipeline_sqm': 151700, 'pipeline_eur': 385.1, 'lok_occ': 0.836,
          'trend': [['Q1-26', 0.031, 0.012], ['Q2-26', 0.036, 0.015], ['Q3-26', 0.043, 0.018]]},
 'SAFE': {'grp_occ': 0.761, 'grp_occ_py': 0.781, 'lfl_occ_py': 0.799, 'mla': 9.69, 'cla': 8.97, 'rev_fy': 246.2, 'rev_g_fy': 0.045, 'lfl_fy': 0.024, 'revpaf_g': -0.014, 'paris_occ_gap': -0.018},
 'BYG': {'ss_occ': 0.792, 'leaseup_occ': 0.395, 'arm_occ': 0.742, 'all_occ': 0.737, 'gap_dec': -0.011, 'lfl_london': 0.029, 'lfl_se': 0.027, 'lfl_reg': 0.036, 'store_ebitda_h1': 75.4, 'margin_h1': 0.697, 'reval': -286.1, 'pipeline': 10, 'london_share': 0.75}}
# exact store locations: All The Places (run 2026-12-05; Storebox 2026-11-14), OpenStreetMap via Photon for Big Yellow/Armadillo
BR = {'S': 'SHUR', 'F': 'SAFE', 'Y': 'BYG', 'R': 'ARM', 'A': 'Access', 'U': 'UKSC', 'H': 'Homebox', 'X': 'Annexx', 'B': 'Bluespace', 'O': 'OhMyBox', 'M': 'MyPlace', 'T': 'Storebox'}
STORES = []
for fn in ['stores_shur.txt', 'stores_big.txt', 'stores_byg.txt', 'stores_safe_eu.txt', 'stores_priv.txt']:
    for ln in open(fn, encoding='utf-8'):
        p = ln.rstrip('\n').split('|')
        if len(p) < 5: continue
        STORES.append([BR[p[0]], float(p[1]), float(p[2]), p[3], p[4]] + ([p[5], p[6]] if len(p) >= 7 else []))

# ---------------------------------------------------------------- prices: Yahoo Finance via laptop browser (weekly to Nov-25, daily after); live top-up from Alpha Vantage in the page
PXT = open('px.txt', encoding='utf-8').read().split('\n')
PX = {'start': PXT[0].split(' ')[1], 'dd': [int(x) for x in PXT[1][3:].split(',')], 's': {}, 'divs': {}}
i = 2
while PXT[i] != 'DIVS':
    sym, vals = PXT[i].split(' ', 1); PX['s'][sym] = [float(v) if v else None for v in vals.split(',')]; i += 1
for ln in PXT[i + 1:]:
    sym, rest = ln.split(':', 1); PX['divs'][sym] = [[a, float(b)] for a, b in (x.split('=') for x in rest.split(';'))]
PX['asof'] = '2026-12-18'
P2 = open('px2.txt', encoding='utf-8').read().split('\n')
for ln in P2[1:]:
    sym, vals = ln.split(' ', 1); PX['s'][sym] = [float(v) if v else None for v in vals.split(',')]
for ln in open('px3.txt', encoding='utf-8'):   # indirect and adjacent names, Yahoo daily mapped onto the same grid (21 Dec 2026, hash-checked)
    sym, _h, vals = ln.strip().split(' '); PX['s'][sym] = [float(v) if v else None for v in vals.split(',')][:len(PX['dd'])]
for sym in ['PSA', 'EXR', 'CUBE', 'SMA', 'SELF', 'SVI.TO', 'SKG.AX', '^FN12']: PX['s'].pop(sym, None)   # Europe focus: US and other non-European names removed 21 Dec 2026
# listed self-storage universe (Yahoo Finance quoteSummary, 20 Dec 2026); FX to USD (Yahoo, 18-20 Dec 2026)
FXUSD = {'USD': 1, 'EUR': 1.0669, 'GBP': 1.2772, 'GBp': 0.012772, 'CAD': 0.6933, 'AUD': 0.6462, 'ZAc': 0.000564, 'ZAR': 0.0564}
# y, name, country, exch, cur, px, chg1d, mcap(local), lo52, hi52, dy, pe, fpe, pb, ev_ebitda, ev(local), tgt, nA, recMean, revG, ebitdaM, rev(local), debt(local), note
PEERS = [
 ['SHUR.BR', 'Shurgard Self Storage', 'Europe (7)', 'Euronext Brussels', 'EUR', 24.60, 0.0061, 2483919104, None, None, 0.0476, 7.96, 14.48, 0.55, 16.08, None, 28.24, 17, 2.25, 0.032, 0.572, 457385984, None, 'Europe\'s largest owner-operator; Public Storage owns 35%.'],
 ['SAFE.L', 'Safestore Holdings', 'UK, Paris, EU', 'London', 'GBp', 556, 0.0128, 1214444160, None, None, 0.0561, 18.53, 13.64, None, 16.25, None, 688.3, 12, 2.33, 0.087, 0.578, 246600000, None, 'UK leader by stores; Paris and expansion markets.'],
 ['BYG.L', 'Big Yellow Group', 'UK', 'London', 'GBp', 914, 0.0055, 1791988992, None, None, 0.0524, None, 15.46, None, 17.19, None, 1021.4, 15, 2.27, 0.039, 0.624, 213296992, None, 'London-weighted; activist pressure for a sale.'],
 ['CITYVA.HE', 'Cityvarasto', 'Finland', 'Helsinki', 'EUR', 13.70, -0.0036, 109427888, 12.55, 19.66, 0.008, 10.54, 11.23, 0.69, 11.85, 156133888, 17.5, 1, None, 0.106, 0.440, 29956000, 51654000, 'Finland\'s largest operator, about 100 facilities; micro-cap.'],
 ['SSS.JO', 'Stor-Age Property REIT', 'South Africa, UK', 'Johannesburg', 'ZAc', 1562, 0.0176, 8009307136, 1471, 1932, 0.0810, 6.08, 11.08, None, 13.94, 12184960000, 1729.7, 3, None, 0.016, 0.597, 1464704000, 4354603008, 'South Africa\'s largest operator; owns Storage King in the UK.'],
 ['SRE.L', 'Sirius Real Estate', 'Germany, UK', 'London, Johannesburg', 'GBp', 96.65, 0.0036, 1530239232, 85.85, 113.0, 0.0579, 9.67, 12.83, None, 15.70, 2713597696, 126.56, 6, 1.0, 0.168, 0.455, 379800000, 1287299968, 'Business-park owner with a growing self-storage line.'],
 ['REN.MC', 'Renta Corporación', 'Spain', 'Madrid (BME)', 'EUR', 0.558, 0.0182, 18117496, 0.53, 0.938, 0.045, None, None, 0.29, None, 15132808, None, None, None, -0.582, None, 39258000, 3266000, 'Spanish property developer; controls urban self-storage platform Cabe.'],
 ['MONT.BR', 'Montea', 'Belgium, NL, France, Germany', 'Euronext Brussels', 'EUR', 72.10, -0.0014, 1680089984, 60.9, 78.8, 0.0544, 11.65, 13.04, 0.87, 20.64, 3015558144, 77.79, 7, 1.29, 0.013, 0.802, 182192992, 1340660992, 'Logistics REIT.'],
 ['WDP.BR', 'Warehouses De Pauw (WDP)', 'Benelux, France, Germany, Romania', 'Euronext Brussels', 'EUR', 20.34, 0.0020, 5340625920, 18.54, 26.18, 0.0606, 12.33, 12.29, 0.96, 18.45, 8848584704, 25.03, 15, 1.40, 0.056, 0.834, 574876032, 3957797888, 'Warehouse REIT.'],
 ['SGRO.L', 'SEGRO', 'UK, continental Europe', 'London', 'GBp', 953.4, -0.0069, 12899662848, 632.2, 997.4, 0.0333, 43.34, 23.52, None, 33.86, 18045880320, 967.46, 11, 2.82, 0.054, 0.715, 745000000, 5234999808, 'Urban and big-box warehouse REIT, FTSE 100.']]
# tier and how each name is exposed to self storage (pure = storage is the business; stake = listed owner of a storage platform or business line; adj = no storage stake, same urban-warehouse drivers)
PEERCAT = {
 'SHUR.BR': ['pure', 'Owner-operator, about 338 stores in seven countries.'],
 'SAFE.L': ['pure', 'Owner-operator in the UK, Paris, Spain, Benelux; JVs in Germany and Italy.'],
 'BYG.L': ['pure', 'Owner-operator, 91 Big Yellow stores plus 24 Armadillo stores (JV).'],
 'CITYVA.HE': ['pure', 'Owner-operator in Finland, about 100 facilities.'],
 'SSS.JO': ['pure', 'Listed in Johannesburg; owns Storage King in the UK (about 30 stores) and 24.9% of its UK development JV with Moorfield (75.1%).'],
 'SRE.L': ['stake', 'Runs its own self-storage product (Smartspace) in 30+ German business parks and 4 UK sites, revenue above €6m; bought three UK self-storage development sites for about £13m in June 2026.'],
 'REN.MC': ['stake', 'Owns 70% of Cabe, an urban self-storage platform in Spain (BC Partners 30% since Nov 2024): 47 assets valued at €80m at June 2026. Cabe is large relative to Renta\'s €18m market cap.'],
 'MONT.BR': ['adj', 'No self-storage stake found. Urban and logistics warehouse owner: same land, rent and cap-rate drivers. Added from PromCap research.'],
 'WDP.BR': ['adj', 'No self-storage stake found. Warehouse owner: same land, rent and cap-rate drivers. Added from PromCap research.'],
 'SGRO.L': ['adj', 'No self-storage stake found. Urban warehouse owner in London and continental cities: same land, rent and cap-rate drivers. Added from PromCap research.']}
DELISTED = [['24Storage', 'Sweden', 'Taken private by Nuveen (TIAA) in Dec 2021 at SEK 76 a share, about SEK 2.1bn EV, outbidding Shurgard (SEK 72); delisted from Nasdaq First North 7 Jan 2022'],
 ['Self Storage Group (OK Minilager, City Self-Storage)', 'Norway, Sweden, Denmark', 'Taken private by T-C Storage HoldCo (TIAA vehicle) at NOK 40 a share, about NOK 3.8bn; delisted from Oslo Børs 14 Dec 2023'],
 ['Lok\'nStore', 'UK', 'Acquired by Shurgard in 2024 (28 stores)']]
# private capital behind European platforms (not listed unless stated)
PRIVCAP = [
 ['Nuveen Real Estate (TIAA)', '24Storage and Green Storage (Sweden); Self Storage Group (Norway, Sweden, Denmark)', 'Took both listed operators private (2021, 2023); Safestore\'s partner in its Italian JV', 'https://realassets.ipe.com/news/nuveen-to-take-self-storage-firm-private-and-plans-european-expansion/10056770.article'],
 ['Moorfield Group', 'Storage King UK JV with Stor-Age', '75.1% majority partner since 2020; Stor-Age manages the stores', 'https://www.insideselfstorage.com/self-storage-industry-news/moorfield-stor-age-joint-venture-buys-storagebase-self-storage-portfolio-in-south-england'],
 ['BC Partners Real Estate', 'Cabe (Spain)', '30% for a €40m commitment, Nov 2024; Renta Corporación keeps 70% and runs it', 'https://app.mergerlinks.com/transactions/2024-11-07-cabe'],
 ['Heitman', 'Servistore (Sweden, no. 3)', 'Majority stake, Feb 2025', 'https://businesswire.com/news/home/20250224479918/en/Heitman-Acquires-Majority-Stake-in-Swedish-Self-Storage-Operator'],
 ['Ardian', 'Casaforte (Italy)', 'Majority stake, Mar 2026; more than €300m deployed in Italy and France since 2023, a further €200m planned for Spain and Germany', 'https://www.savills.lu/research_articles/261515/396571-0'],
 ['Mitiska REIM', 'HeyLager (Germany)', 'JV, May 2026: six operating sites plus 15–20 developments', 'https://www.fedessa.org/static/7c2fa87c-afc0-4fc5-8948430c5d43e563/FEDESSAAnnualIndustryReport2026web.pdf'],
 ['Patron Capital and DeA Capital', 'New French regional platform', 'First assets Oct 2026; Safestore holds 10%. DeA Capital S.p.A. is listed in Milan', 'https://www.bclplaw.com/en-US/events-insights-news/bclp-advises-patron-capital-and-dea-capital-on-a-french-self-storage-platform.html'],
 ['QuadReal (British Columbia pension manager)', 'Cinch Self Storage (UK)', 'Acquired, H1 2026', 'https://www.savills.co.uk/research_articles/229130/393075-0'],
 ['Fremont Group (Bechtel family office)', 'Bluespace (Spain, Portugal, France, Italy)', 'Owner since 2014', 'https://www.bluespace.es/wp-content/uploads/2025/07/Bluespace-ESG-Report-2024_EN_compressed.pdf'],
 ['Oakglen (via LBS Properties)', 'Spectrum Storage Group (Storebox UK and Lovespace)', 'Lead investor; backed the Dec 2026 purchase of Boxx Storage and Make Space (nine sites), taking Spectrum to 38 UK sites', 'https://www.insideselfstorage.com/acquisitions-buying/spectrum-storage-group-acquires-boxx-storage-and-make-space-self-storage-in-the-uk'],
 ['Davidson Kempner and Pithos Capital', 'UK Storage Company', 'Bought from the founders', 'https://www.oaklins.com/news/en-CZ/228377-large-independent-uk-self-storage-business-acquired-by-global-investor-syndicate/'],
 ['CapitaLand Investment (listed in Singapore)', 'Access Self Storage (UK, about 57 stores)', 'Reported agreement to buy for just over £1bn; paperwork not signed at the time of the report', 'https://bmmagazine.co.uk/news/temasek-capitaland-access-self-storage-uk-deal/']]
BACKER = {'Bluespace': 'Fremont Group (Bechtel family office), since 2014', 'Access': 'Lalji family; CapitaLand reported to have agreed a £1bn+ purchase', 'UKSC': 'Davidson Kempner and Pithos Capital', 'Homebox': 'Groupe Rousselet (founding family)'}
DESC = {
 'SHUR': 'Europe\'s largest self-storage owner-operator: about 338 stores in France, the Netherlands, Sweden, the UK, Germany, Belgium and Denmark. US-based Shurgard brought the concept to Europe in 1995; listed on Euronext Brussels since 2018, with Public Storage holding about 35%. Grows by building stores and buying portfolios (Lok\'nStore, UK, 2024). Year end 31 December.',
 'SAFE': 'The UK\'s largest self-storage group, founded in 1998 and listed in London since 2007 (FTSE 250). Bought Paris operator Une Pièce en Plus in 2004 and has since expanded into Spain, the Netherlands and Belgium, with joint ventures in Germany and Italy. Around 105,000 customers. Year end 31 October.',
 'BYG': 'Describes itself as the UK\'s leading self-storage brand: 91 Big Yellow stores plus 24 Armadillo stores it runs and part-owns, with about three-quarters of store revenue from London and the South East. Founded in 1998; builds large purpose-built stores. John Hunter took over as CEO from Jim Gibson in July 2026; activist shareholders are pushing for a sale. Year end 31 March.'}
SH = 'https://static.shurgard.com/corporate/-/media/shurgard/investor/'
DOCS = {
 'SHUR': [['Q3 2026 results', '2026-11-11', 'res', SH + 'news/20261111-shurgard-third-quarter-2026-results.pdf', 'Latest quarter, press release (PDF)'],
          ['Q3 2026 results data', '2026-11-11', 'xls', SH + 'docs/reports-presentations/2026/20261111-shurgard-q3-results-excel.xlsx', 'Excel'],
          ['Company presentation incl. Q3 2026', '2026-11-30', 'pdf', SH + 'docs/reports-presentations/2026/20261130-company-presentation.pdf', 'PDF'],
          ['H1 2026 earnings call transcript', '2026-08-12', 'tr', SH + 'docs/reports-presentations/2026/20260812-shurgard-h1-2026-earnings-call-transcript.pdf', 'Latest call (Q3 had no call). Shurgard\'s own transcript (PDF)'],
          ['H1 2026 interim report', '2026-08-12', 'pdf', SH + 'docs/reports-presentations/2026/20260812-shurgard-h1-2026-report.pdf', 'PDF'],
          ['H1 2026 results presentation', '2026-08-12', 'pdf', SH + 'docs/reports-presentations/2026/20260812-shurgard-h1-2026-results-presentation.pdf', 'PDF']],
 'SAFE': [['Q4 2026 trading update', '2026-11-26', 'res', 'https://corporate.safestore.com/media-centre/latest-news/fourth-quarter-26-11-26/', 'Latest quarter, Aug–Oct 2026 (web page)'],
          ['FY2025 results call transcript', '2026-01-15', 'tr', 'docs/Safestore_FY2025_results_call_transcript.pdf', 'Latest transcript available; Quartr has none for the H1 2026 call. Generated from Quartr (PDF)', 'https://web.quartr.com/m/events/384423'],
          ['H1 2026 interim results', '2026-06-11', 'pdf', 'https://corporate.safestore.com/getattachment/a0854805-66b1-45e8-b544-40d70a362b7a/26-06-11-Safestore-RNS-H1-Statement-FY26_FINAL.pdf', 'Latest full report (PDF)'],
          ['H1 2026 results presentation', '2026-06-11', 'pdf', 'https://corporate.safestore.com/getattachment/274d81da-20fc-499e-b85a-b9b08bba561f/FINAL-Investor-Presentation.pdf', 'PDF'],
          ['Investor Day presentation', '2026-10-15', 'pdf', 'https://corporate.safestore.com/getattachment/ddc839f8-9bc4-42ff-91ca-5c679d364a88/Investor-Day-15-October-2026-_vF.pdf', 'PDF']],
 'BYG': [['H1 FY27 interim results', '2026-11-16', 'res', 'https://corporate.bigyellow.co.uk/media/1977/download/Big%20Yellow%20Group%20PLC%2030%20September%202026%20Interim%20Results%20Announcement.pdf?v=1', 'Latest results, six months to 30 Sep 2026 (PDF)'],
          ['H1 FY27 results call transcript', '2026-11-17', 'tr', 'docs/BigYellow_H1_FY27_results_call_transcript.pdf', 'Generated from Quartr (PDF)', 'https://web.quartr.com/m/events/676267'],
          ['H1 FY27 results presentation', '2026-11-17', 'quartr', 'https://web.quartr.com/m/documents/4264083', 'Slides on Quartr (not yet on the company site)'],
          ['FY26 results presentation', '2026-05-19', 'pdf', 'https://corporate.bigyellow.co.uk/media/1468/download/Big_Yellow_Group_PLC_31_March_2026_Year_End_Results_Presentation%20%281%29.pdf?v=2', 'Year to 31 Mar 2026 (PDF)'],
          ['Annual Report 2026', None, 'pdf', 'https://corporate.bigyellow.co.uk/media/1599/download/BigYellow_Annual%20Report%20%26%20Accounts%202026%20%28full%29.pdf?v=1', 'Year to 31 Mar 2026 (PDF)']]}
# consensus snapshot: Yahoo Finance quoteSummary, 20 Dec 2026 (brokers contributing to Yahoo; not FactSet)
CONS = {
 'SHUR': {'tMean': 28.24, 'tMed': 27.5, 'tHi': 42, 'tLo': 22, 'nA': 17, 'rec': [1, 6, 8, 0, 1], 'recMean': 2.25, 'fy0': 'FY26 (Dec-26)', 'fy1': 'FY27 (Dec-27)', 'eps0': [1.653, 1.632, 1.694, 15, 1.647], 'eps1': [1.698, 1.60, 1.76, 15, 1.712], 'rev0': 467.7, 'rev1': 493.1, 'beta': 0.79, 'inst': 0.472, 'ins': 0.353, 'avgVol': 65685, 'ma50': 24.53, 'ma200': 24.72, 'earn': '2027-03-04', 'exDiv': '2026-09-28'},
 'SAFE': {'tMean': 688.3, 'tMed': 660, 'tHi': 983, 'tLo': 500, 'nA': 12, 'rec': [2, 5, 3, 2, 0], 'recMean': 2.33, 'fy0': 'FY26 (Oct-26)', 'fy1': 'FY27 (Oct-27)', 'eps0': [40.50, 39.30, 43.15, 12, 40.91], 'eps1': [40.76, 38.30, 42.73, 12, 42.16], 'rev0': 246.0, 'rev1': 259.5, 'beta': 1.18, 'inst': 0.571, 'ins': 0.018, 'avgVol': 760381, 'ma50': 541.5, 'ma200': 596.2, 'earn': '2027-01-14', 'exDiv': '2026-07-02'},
 'BYG': {'tMean': 1021.4, 'tMed': 1030, 'tHi': 1319, 'tLo': 830, 'nA': 15, 'rec': [2, 7, 3, 2, 1], 'recMean': 2.27, 'fy0': 'FY27 (Mar-27)', 'fy1': 'FY28 (Mar-28)', 'eps0': [57.87, 55.91, 61.06, 15, 58.69], 'eps1': [59.12, 53.11, 63.80, 15, 60.77], 'rev0': 216.3, 'rev1': 226.7, 'beta': 0.95, 'inst': 0.819, 'ins': 0.061, 'avgVol': 391889, 'ma50': 912.3, 'ma200': 878.3, 'earn': '2027-05-17', 'exDiv': '2026-12-31'}}
LOGO = {
 'SHUR': {'img': 'https://static.shurgard.com/-/media/shurgard/general/logo/shurgard-logo-black-svg.svg?la=en-GB&hash=80DFB7A097C34F4ABAFA57B202B57F1F', 'bg': '#ffffff', 'fav': 'https://www.google.com/s2/favicons?domain=shurgard.com&sz=64', 'site': 'https://www.shurgard.com/corporate'},
 'SAFE': {'img': 'https://www.safestore.co.uk/getmedia/d609f49c-2dfe-4114-bfc1-6910ec8abecc/c-logo.svg?ext=.svg', 'bg': '#173a6a', 'fav': 'https://www.google.com/s2/favicons?domain=safestore.co.uk&sz=64', 'site': 'https://www.safestore.com/'},
 'BYG': {'img': None, 'bg': '#ffd200', 'fav': 'https://www.google.com/s2/favicons?domain=bigyellow.co.uk&sz=64', 'site': 'https://corporate.bigyellow.co.uk/'}}

SOURCES = [
 # [dataset, source, as-of, provenance, url, max age days]
 ['Shurgard Q3-26 operations, country table, NTA, LTV, net debt', 'Shurgard Q3 2026 results (11 Nov 2026), Quartr', '2026-09-30', 'R', QUARTR['SHUR_Q3'], 120],
 ['Shurgard property value, guidance', 'Shurgard H1 2026 interim report (12 Aug 2026), Quartr', '2026-06-30', 'R', QUARTR['SHUR_H1'], 200],
 ['Shurgard exit cap rate, FY25 NOI', 'Shurgard 2025 annual report (26 Feb 2026), Quartr', '2025-12-31', 'R', QUARTR['SHUR_FY25'], 400],
 ['Safestore Q4-26 trading', 'Safestore Q4 trading update (26 Nov 2026), Quartr', '2026-10-31', 'R', QUARTR['SAFE_Q4'], 120],
 ['Safestore NTA, LTV, net debt', 'Safestore H1 2026 interim report (11 Jun 2026), Quartr', '2026-04-30', 'R', QUARTR['SAFE_H1'], 200],
 ['Big Yellow H1 FY27', 'Big Yellow H1 FY27 interim report (16 Nov 2026), Quartr', '2026-09-30', 'R', QUARTR['BYG_H1'], 120],
 ['Big Yellow FY26 EPS, dividend, store EBITDA', 'Big Yellow FY26 annual report (May 2026), Quartr', '2026-03-31', 'R', QUARTR['BYG_FY26'], 400],
 ['Share prices, shares outstanding', 'Stockopedia (SHUR, SAFE, 19 Dec 2026); 6ix (BYG, 18 Dec 2026)', '2026-12-19', 'R', 'https://www.stockopedia.com/share-prices/shurgard-self-storage-EBR:SHUR/', 5],
 ['52-week ranges', 'Motley Fool (SHUR, SAFE), 6ix (BYG), Dec 2026', '2026-12-18', 'R', 'https://www.fool.com/quote/enxt/shur/', 10],
 ['Country market data', 'FEDESSA / CBRE European Self Storage Annual Industry Report 2025 (survey at 31 Mar 2025)', '2025-03-31', 'R', 'https://www.fedessa.org/resource/fedessa-european-industry-report-2025.html', 540],
 ['European occupancy 2026', 'FEDESSA / CBRE 2026 report (17 Nov 2026)', '2026-03-31', 'R', 'https://www.insideselfstorage.com/associations/fedessa-cbre-release-15th-annual-report-on-the-state-of-the-self-storage-industry-in-europe', 540],
 ['Population by country', 'Eurostat / ONS, 1 Jan 2025, rounded', '2025-01-01', 'E', 'https://ec.europa.eu/eurostat', 730],
 ['Policy rates', 'ECB and Bank of England decisions, 17 Dec 2026', '2026-12-17', 'R', 'https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2026/december-2026?type=content', 60],
 ['Bond yields', 'Trading Economics, mid-Nov 2026', '2026-11-16', 'R', 'https://tradingeconomics.com/united-kingdom/government-bond-yield/news/601531', 30],
 ['UK housing transactions', 'HMRC monthly property transactions, Oct 2026', '2026-10-31', 'R', 'https://www.gov.uk/government/statistics/monthly-property-transactions-completed-in-the-uk-with-value-40000-or-above', 60],
 ['GBP/EUR', FX['src'], FX['asof'], 'R', 'https://currency.wiki/de/eur-gbp', 10],
 ['Analyst targets, ratings, EPS estimates', 'Yahoo Finance consensus snapshot (not FactSet)', '2026-12-20', 'R', 'https://finance.yahoo.com/quote/BYG.L/analysis/', 14],
 ['Listed peer universe: prices, multiples, targets', 'Yahoo Finance quoteSummary and 5-year history (indirect and adjacent names 21 Dec 2026)', '2026-12-21', 'R', 'https://finance.yahoo.com/quote/SRE.L/key-statistics/', 7],
 ['Indirect exposure: Sirius, Renta Corporación', 'Sirius RNS 25 Jun 2026 and FY26 call; Renta H1 2026 results (29 Jul 2026)', '2026-07-29', 'R', 'https://www.investegate.co.uk/announcement/rns/sirius-real-estate-ltd---sre/uk-disposals-and-self-storage-acquisitions-update/9635328', 200],
 ['Private capital and take-privates', 'IPE Real Assets, FEDESSA 2026, Savills 2026, Inside Self-Storage, company releases', '2026-12-17', 'R', 'https://www.fedessa.org/static/7c2fa87c-afc0-4fc5-8948430c5d43e563/FEDESSAAnnualIndustryReport2026web.pdf', 200],
 ['Results documents and transcripts', 'Company IR sites and Quartr event list (checked 28 Dec 2026: no new documents); Quartr transcripts', '2026-12-28', 'R', 'https://www.shurgard.com/corporate/investors/reports-and-presentations', 60],
 ['Share price history (5 years) and benchmarks', 'Yahoo Finance; daily top-up from Alpha Vantage when the file opens', '2026-12-18', 'R', 'https://finance.yahoo.com/quote/SHUR.BR/history/', 5],
 ['FactSet consensus NTA, DPS, multiples history', 'Not yet loaded: FactSet screenshots requested', None, 'A', '', 0],
 ['Exact store locations (Shurgard)', 'Shurgard store finder, shurgard.com (365 stores incl. 3 not yet open)', '2026-12-21', 'R', 'https://www.shurgard.com/corporate/about-shurgard/all-stores', 90],
 ['Exact store locations (Safestore UK, private chains)', 'All The Places run 2026-12-05 (Storebox 2026-11-14), CC0', '2026-12-05', 'R', 'https://www.alltheplaces.xyz/', 60],
 ['Exact store locations (Big Yellow, Armadillo)', 'OpenStreetMap via Photon geocoder, plus bigyellow.co.uk store pages; partial (84 of 115)', '2026-12-21', 'R', 'https://www.openstreetmap.org/', 180],
 ['Safestore Paris and continental store locations', 'Safestore store finders: unepieceenplus.com, nl/be/de.safestore.com, ohmybox.es, easybox.it (98 stores)', '2026-12-21', 'R', 'https://www.unepieceenplus.com/', 90]]

data = {'today': TODAY, 'fx': FX, 'geo': geo, 'countries': countries, 'foot': FOOT, 'co': CO, 'lfl': LFL, 'safe_mkt': SAFE_MKT,
        'rates': RATES, 'macro': MACRO, 'upcoming': UPCOMING, 'news': NEWS, 'byg_px': BYG_PX, 'sources': SOURCES, 'quartr': QUARTR, 'extra': EXTRA, 'stores': STORES, 'px': PX, 'cons': CONS, 'logo': LOGO, 'peers': PEERS, 'peercat': PEERCAT, 'delisted': DELISTED, 'privcap': PRIVCAP, 'backer': BACKER, 'desc': DESC, 'docs': DOCS, 'fxusd': FXUSD}
s = json.dumps(data, separators=(',', ':'), ensure_ascii=False)
open('eu_data.json', 'w').write(s)
print('bytes', len(s), 'countries', len(feats))
for k, c in CO.items():
    print(k, 'mcap', c['mcap'], 'ev', c['ev'], 'P/NTA', c['pnta'], 'P/E', c['pe'], 'yld', c['yld'], 'payout', c['payout'], 'EBITDA y', c['ebitda_y'], 'NOI y', c['noi_y'], 'ND/EBITDA', c['ndebitda'], 'mcap€', c['mcap_eur'])
