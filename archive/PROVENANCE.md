# Provenance

Retrieved 2026-12-09 by `scripts/fetch.mjs` (one run, frozen snapshot), except the two files marked below. No key or login is needed. Every request sends `User-Agent: datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`; OECD requests go through `curl` (Node's fetch gets HTTP 500 from the OECD SDMX API on larger files). `sources.json` records each URL, size, SHA-256 and retrieval date. Web pages have their `<script>` blocks emptied; no API keys or tokens were found in any archived page. Terms were read before any download.

All primary publishers: no republisher (Our World in Data, World Bank) is used. The one reused Core dataset (`us-federal-outlays-by-function`) is itself built from OMB and Treasury.

## What was fetched

| File | Source | What it is |
|---|---|---|
| `imf-pfmh-ie.json` | IMF DataMapper API `/ie` | Public Finances in Modern History, "Interest paid on public debt, percent of GDP", every country the IMF holds (the 20 here are selected at build). One request. |
| `imf-indicators.json` | IMF DataMapper API `/indicators` | Indicator labels, source line ("Public Finances in Modern History Database (Dec 2025)") and last-modified date. |
| `imf-copyright-and-terms.html` | https://www.imf.org/en/about/copyright-and-terms | IMF Copyright and Usage, including the Special Terms for Statistical Data. |
| `sipri-milex-database.xlsx` | SIPRI | Military Expenditure Database 1949-2025 (v1.2, revised 27 April 2026). Sheets used: `Share of GDP`, `Local currency calendar years`, `Footnotes`. |
| `sipri-milex-page.html`, `sipri-terms-and-conditions.html`, `sipri-sources-and-methods.html` | SIPRI | Database page, terms and conditions, and the definition of military expenditure. |
| `oecd-d41-general-government.csv` | OECD SDMX `OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_EXP` | Table 12, general government (S13), transaction D41 interest, national currency, current prices, annual, 16 OECD countries (Turkey has no D41 in this table). Millions of national currency. |
| `oecd-gdp-national-currency.csv` | OECD SDMX `DSD_NAMAIN10@DF_TABLE1_EXPENDITURE` | Table 1, B1GQ GDP, national currency, current prices, annual, millions. |
| `oecd-table12-exp-dataflow.xml` | OECD SDMX dataflow record | Title and version of the Table 12 dataflow. |
| `omb-hist10z1-fy2027.xlsx` | https://www.whitehouse.gov/wp-content/uploads/2026/04/hist10z1_fy2027.xlsx | OMB Historical Table 10.1, GDP in billions of dollars by fiscal year, 1940 to 2031 (2026 onwards are OMB estimates). |
| `us-outlays-extract.csv` | https://datahub.io/core/us-federal-outlays-by-function | **Copied, not fetched**: the 186 rows for function 050 (National Defense) and 900 (Net Interest) from `data/outlays-by-function.csv` of github.com/datasets/us-federal-outlays-by-function at commit f0acc9a (2026-11-29), whose file has SHA-256 `a602d23d...39c7a2`. Retrieved from the sibling checkout on 2026-12-09. |
| `whitehouse-copyright.html` | https://www.whitehouse.gov/copyright/ | White House copyright page. |
| `ons-nmfx-cg-net-interest.csv`, `ons-ybha-gdp.csv` | ONS time series generator | NMFX "CG: Current expenditure: Net Interest payable: £m CPNSA" (annual, calendar year, 1946 to 2025, plus quarters) and YBHA "Gross Domestic Product at market prices: Current price: Seasonally adjusted £m" (annual from 1948). |
| `ons-terms.html` | https://www.ons.gov.uk/help/termsandconditions | ONS terms and conditions (Open Government Licence). |
| `boe-legal.html` | https://www.bankofengland.co.uk/legal | Bank of England legal page, kept because its "A millennium of macroeconomic data" spreadsheet was considered and not used. |
| `cia-noren-analysis-of-the-soviet-economy.pdf` | https://www.cia.gov/resources/csi/static/Watching-the-Bear-2-Chap2-TheEconomy.pdf | **Fetched once by hand**, James Noren, "CIA's Analysis of the Soviet Economy", CIA Center for the Study of Intelligence. Read for what open CIA estimates of Soviet defence spending exist; no data taken from it. |

## Sources considered and not used

- **Bank of England, "A millennium of macroeconomic data for the UK"** (v3.1, to 2016): central government interest (back to 1688) and a first-pass defence series (1855 to 2016). Not used: its legal page allows download "for personal use or internal use within an individual organisation for non-commercial purposes" and says "The Bank typically grants permission for non-commercial re-use", so redistribution needs the Bank's permission (verbatim in `boe-legal.html`). ONS series replace it for UK interest from 1946; SIPRI has UK defence from 1950; UK defence before 1950 is not in this dataset. The workbook was opened to read its layout only and is not archived.
- **Office for Budget Responsibility, public finances databank**: refused scripted access with a Cloudflare challenge (HTTP 403, "Just a moment"). Not worked around.
- **OECD COFOG (general government defence expenditure)**: starts in the 1990s and duplicates SIPRI's role; not used.
- **National series for France (INSEE) and Japan (Ministry of Finance, Cabinet Office)** before OECD's start (1995 and 2005): not built; the IMF series covers these countries from the 1870s to 1880s.
- **Soviet Union**: SIPRI has no share of GDP and four years of roubles (1987 to 1990). CIA estimates exist (see the Noren chapter) but are published as ranges and charts, and revised sharply in 1976; ACDA's World Military Expenditures and Arms Transfers editions (US government, scanned PDFs on state.gov) are understood to repeat Soviet shares of GNP in their text on the CIA's changing estimates; they were not opened or extracted. None is used.

## How the series are built (`scripts/build.mjs`)

- **IMF**: `values.ie[iso3][year]`, kept for the 20 countries; rounded to 4 decimals. No local currency value.
- **SIPRI**: `Share of GDP` times 100 (4 decimals) and `Local currency calendar years` divided by 1,000,000 (millions), by country name; blue and red font colours become `estimate` and `uncertain` as in the Core dataset `military-expenditure`. `...` (unavailable) and `xxx` (country did not exist) cells are skipped. Currency is mapped from the country to an ISO code (SIPRI names it only in words).
- **OECD**: D41 (S13, XDC, current prices) divided by B1GQ (XDC, current prices) for the same country and year, both millions; the build stops if the unit multiplier or currency differ. OECD observation status P or E becomes `provisional`.
- **OMB**: outlays in millions of dollars from the extract, over OMB GDP (billions times 1,000), fiscal years; only `actual` rows (OMB projections for 2027 to 2031 are dropped); a ratio whose year's GDP is labelled "estimate" is `provisional` (fiscal 2026).
- **ONS**: NMFX annual divided by YBHA annual, calendar years; 1946 and 1947 have no GDP, so only the local value is kept.
- **Checks** (the build stops if any fails): no duplicate country-year-series; no share below 0 or above 100; OECD units consistent; every country has at least one year with both headline figures; spot values (US SIPRI 2025 between 2% and 5%, UK IMF 2024 between 1% and 6%, OMB net interest FY2024 = 879,879, ONS NMFX 2025 = 97,643).

## Licence

Mixed; see the README's Source and licence section for the quoted terms. Summary: IMF Special Terms for Statistical Data (redistribution with attribution; commercial reuse needs permission; automated bulk download barred without permission: three requests made); SIPRI terms and conditions (fair use, non-commercial; commercial use must be authorized); OECD (our reading: reuse with attribution; the OECD terms page itself was not archived); OMB and Treasury (US government, not copyright protected); ONS (Open Government Licence v3.0). Rufus approved semi-closed sources such as the IMF on 2026-12-04 (Factory `raw/2026-12-04-closed-sources-ok.md`).

The dataset-check gate accepts a package when any listed licence is on its open allowlist. Here the OGL, US public domain and OECD entries are open and the IMF and SIPRI entries are not: the headline `comparison.csv` is built from the IMF and SIPRI series, so the package as a whole is non-commercial. The README says so in its second paragraph.

## Upkeep

Frozen snapshot of 2026-12-09. No scheduled refresh: the IMF bars automated bulk download, SIPRI revises its whole database each year and the README quotes dated figures. To refresh, rerun `scripts/fetch.mjs` and `scripts/build.mjs`, update the README numbers with `scripts/recompute.mjs` and have a second agent re-check them.
