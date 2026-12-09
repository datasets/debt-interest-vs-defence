# Fact check: debt-interest-vs-defence

Recompute from the CSVs: `node scripts/recompute.mjs` prints every number below. Spot-check rows against the archive: SIPRI `archive/sipri-milex-database.xlsx` (sheets `Share of GDP`, `Local currency calendar years`), IMF `archive/imf-pfmh-ie.json` (`values.ie.<ISO3>.<year>`), OECD `archive/oecd-d41-general-government.csv` and `archive/oecd-gdp-national-currency.csv` (millions of national currency), OMB `archive/omb-hist10z1-fy2027.xlsx` (GDP, billions) and `archive/us-outlays-extract.csv` (millions), ONS `archive/ons-nmfx-cg-net-interest.csv` and `archive/ons-ybha-gdp.csv` (GBP million).

Claims to check (README lede, What stands out, Method and caveats; datapackage.json description; PACK.md):

- 11 of 20 countries with both figures had interest above military spending in 2024; 0 of 16 in 1960; 2 of 18 in 1970; 8 of 18 in 1980; 11 of 18 in 1990; 17 of 20 in 2000; 13 of 20 in 2010; 7 of 20 in 2020. (comparison.csv, `interest_exceeds_defence`.)
- 2024 interest / defence, % of GDP: US 3.95/3.43 (above since 2023); UK 2.84/2.44 (since 2021); France 2.06/2.01 (since 2024, previously 1992-2016); Japan 1.49/1.29 (every year since 1973); Italy 3.89/1.59 (since 1974); Canada 3.53/1.35 (since 1966); Spain, Greece, Turkey, India, Brazil above; Germany 1.06/1.84, Australia, Netherlands, Sweden, Norway, South Korea, Israel, Poland, Russia not.
- Japan 1990: interest 3.47, defence 0.94.
- UK: defence 10.96% of GDP in 1953 (peak) and 7.09% in 1960; interest 4.18% in 1953 and 3.70% in 1960; 2024 2.84 interest and 2.44 defence; interest above defence in 1981, 1995-2000, 2010-2019 and 2021-2024; ONS net interest 3.21% of GDP in 2025 (97,643 / 3,044,594), SIPRI defence 2.35%.
- US federal budget (OMB, fiscal years): net interest 3.04% and national defense 3.02% of GDP in FY2024 (879,879 and 873,523 million dollars over GDP of 28,947.9 billion); FY2026 3.28 and 3.01; FY1953 defense 13.82 and net interest 1.35 (README says 1.3%); FY1960 9.01 and 1.30. Net interest above defense only in FY2024, FY2025, FY2026.
- US 2024 interest: 3.95% (IMF), 4.72% (OECD general government), 3.04% (OMB net interest).
- Germany 2025: SIPRI 2.27; 2024 IMF interest 1.06. Poland 2024 3.75 defence, 2.20 interest. Russia 2024 6.87 defence, 1.19 interest; Russia SIPRI 1992 4.43%, 2025 7.50%.
- IMF and OECD differ by less than 0.1 point in 2024 for UK (2.84, 2.85), France (2.06, 2.05), Germany (1.06, 1.05), Italy (3.89, 3.87); differ more for Japan (1.49, 1.23) and US (3.95, 4.72). US interest above SIPRI defence: IMF from 2023, OECD general government from 2014 (every year 2014-2025; Codex's first pass said 2021, which the CSV does not support).
- Soviet Union: SIPRI roubles 1987 to 1990 only (137,300; 138,300; 133,700; 123,400 million), no share of GDP.
- Counts and spans: comparison.csv 2,530 rows and 20 countries; series.csv 4,762 rows; 284 rows with SIPRI estimate or uncertain flag; OECD D41 for 16 countries starting between 1959 and 2005; IMF interest start years (UK 1800, Japan 1875, Germany 1880, US 1929), SIPRI start years (US 1949, France 1950, Japan 1952); Russia IMF interest 1885-1912, 1928-1933 (some years), 1998 onwards.
- Licence quotes in README Source and licence against the archived pages: `imf-copyright-and-terms.html`, `sipri-terms-and-conditions.html`, `whitehouse-copyright.html`, `ons-terms.html`, `boe-legal.html`; the CIA statement ("11-13 percent of GNP (instead of less than 8 percent)", May 1976) against `cia-noren-analysis-of-the-soviet-economy.pdf`.

Mechanical checks done by the wrangler: `node scripts/build.mjs` (all build checks pass); `node ../datapressr/scripts/validate-datapackage.mjs .` (0 errors, values checked); gate result recorded in the Factory bead.
