In 2024, 11 of the 20 countries covered paid more in interest on their government debt than they spent on their militaries, against none in 1960. The US has been one of them since 2023 on this broad measure, and since 2024 on its federal budget alone. Interest and military spending as a share of GDP for each country, interest back to the 1800s and military spending since 1949, from the IMF and SIPRI.

This is a frozen snapshot of 9 December 2026. Use is non-commercial: the headline columns are SIPRI and IMF figures, whose terms require attribution and bar commercial use without permission (see Source and licence).

## What stands out

- **Interest has overtaken the military in most of the big Western economies, and in Japan it did so 50 years ago.** In 2024, interest was above military spending in the US (4.0% of GDP against 3.4%, since 2023), the UK (2.8% against 2.4%, since 2021), France (2.1% against 2.0%, first time since 2016), Italy (3.9% against 1.6%), Canada (3.5% against 1.3%) and Spain, Greece, Turkey, India and Brazil. Japan has paid more interest than it spends on defence every year since 1973 (1.5% against 1.3% in 2024, and 3.5% against 0.9% in 1990). Germany (1.1% against 1.8%), Australia (1.7% against 1.9%), the Netherlands, Sweden, Norway, South Korea, Israel, Poland and Russia are still the other way round.
- **In 1960 not one of the 16 countries with both figures paid more interest than it spent on defence.** The count was 2 of 18 in 1970, 8 of 18 in 1980, 11 of 18 in 1990 and a peak of 17 of 20 in 2000 (also 1998 and 1999). It then fell to 7 of 20 in 2020 and was back to 11 of 20 in 2024.
- **The UK spent far more on defence than on interest in the 1950s, and no longer does.** Military spending was 11.0% of GDP in 1953 and 7.1% in 1960, against interest of about 4% (4.2% in 1953, 3.7% in 1960). By 2024 defence was 2.4% and interest 2.8%. Interest has been above defence in 1981, 1995-2000, 2010-2019 and every year since 2021. On the Office for National Statistics' series, UK central government net interest was 3.2% of GDP in 2025, against 2.4% for defence.
- **The US crossed on the federal budget in fiscal 2024.** Net interest was 3.04% of GDP and national defense 3.02%, and by fiscal 2026 the gap was 3.3% against 3.0%. In 1953, in the Korean War, defense was 13.8% of GDP and net interest 1.3%; in 1960 it was 9.0% against 1.3%. The wider IMF and OECD measures of US interest run higher (4.0% and 4.7% of GDP in 2024, against 3.0% for the federal budget's net interest), which is why they pass defence in other years too: in 2001 and since 2023 on the IMF series, and in 1984, 1988-2003 and since 2014 on OECD's general government measure.
- **There is no Soviet share-of-GDP series for the Cold War.** SIPRI has Soviet military spending in roubles for 1987 to 1990 only and no share of GDP; Russia starts in 1992, at 4.4% of GDP, and reaches 7.5% in 2025 against interest of 1.2% in 2024. CIA estimates of the Soviet burden exist, but the agency raised its 1970s figure from under 8% of GNP to 11-13% in 1976 (James Noren, "CIA's Analysis of the Soviet Economy", archived here) and the estimates found were ranges and charts, not a year-by-year open series, so none are included.

## Stories from this data

- [The US spent more on debt interest than on national defense in 2026](https://datahub.io/blog/us-interest-vs-defense-2026): In fiscal 2026 the US government spent $1,052bn on net interest on its debt, above $1 trillion for the first time, and $965bn on national defense. Interest passed defense in 2024, the first time in budget records going back to 1940.

## Data

Three CSV files in `data/`, UTF-8.

### data/comparison.csv

One row per country and year (2,530 rows, 20 countries), from the first year with either figure. This is the table to chart.

- `country`, `iso3`, `year`.
- `interest_pct_gdp`: interest paid on public debt, % of GDP, from the IMF's Public Finances in Modern History database. 1800 to 2024, start year varies by country (Germany 1880, Japan 1875, the US 1929, the UK 1800).
- `defence_pct_gdp`: military expenditure, % of GDP, from SIPRI. 1949 to 2025, start year varies (by share of GDP: the US 1949, France 1950, Japan 1952).
- `interest_minus_defence_pp`, `interest_exceeds_defence`: the gap in percentage points and whether it is positive, where both figures exist.
- `interest_series`, `defence_series`, `defence_status`: which series, and whether SIPRI marks the figure as an estimate or as highly uncertain.
- `interest_source`, `interest_definition`, `defence_source`, `defence_definition`: what the figure is and where it comes from.

### data/series.csv

Every series, long, one row per country, year and series (4,762 rows), with nominal local currency where the source gives it.

- `series`: `imf-pfmh` (IMF interest, all 20 countries), `sipri` (military spending, all countries and the Soviet Union), `oecd-d41` (OECD general government interest, 16 countries to 2025, start between 1959 and 2005), `omb-net-interest` and `omb-national-defense` (US federal budget, fiscal years 1940 to 2026), `ons-net-interest` (UK central government net interest, 1946 to 2025).
- `pct_gdp`: value as % of GDP. `local_million`: nominal value in millions of local currency at current prices, with `currency` as an ISO code (`SUR` for the Soviet rouble). The IMF series has no local currency value.
- `government_level`, `year_basis`: which government the figure covers and whether the year is a calendar or a fiscal year.
- `status`: `actual`; `estimate` or `uncertain` (SIPRI's own flags); `provisional` (an OECD provisional value, or a US ratio in fiscal 2026 whose GDP is still an OMB estimate).
- `source`, `definition`: on every row.

### data/countries.csv

One row per country: first and last year of the IMF and SIPRI series, the other series available, a short comparability note and SIPRI's own footnotes.

## Method

Interest comes first from the IMF's Public Finances in Modern History database (the `ie` indicator, "Interest paid on public debt, percent of GDP"), fetched in one request from the IMF DataMapper API. It is the only source that reaches back before 1970 for 18 of the 20 countries (Turkey starts in 1970, Poland in 1990). The IMF's appendix says it reports general government where available and marks the sector with dummy variables that the API does not carry, so the level is not recorded per country here. It is the headline interest series for that reason, not because it is the best for every country: where a national series exists it is in `series.csv` and the differences are shown below.

Military spending is SIPRI's, from its share-of-GDP and local-currency (calendar year) sheets, unchanged apart from scaling fractions to percent and local currency to millions. SIPRI's definition covers all current and capital spending on armed forces, defence ministries, paramilitary forces judged trained and equipped for military operations and military space activities, including military pensions where the country reports them (Japan does not) and military aid given. SIPRI says earlier years rest more on secondary sources (IMF Government Finance Statistics, the UN Statistical Yearbook and NATO).

National series add the budget view. For the US, net interest (budget function 900) and national defense (function 050) come from the Core dataset `us-federal-outlays-by-function` (OMB and Treasury) and are divided by OMB's fiscal-year GDP (Table 10.1). For the UK, the Office for National Statistics series NMFX (central government net interest payable) is divided by YBHA (GDP at current market prices). For 16 OECD countries, OECD's general government interest payable (national accounts item D41, Table 12) is divided by OECD's GDP (Table 1), both in national currency. Those ratios are computed here; every other percentage is the source's own.

Out of scope: forecasts (OMB's 2027 to 2031 projections are left out), interest that is not on government debt, and the Bank of England's "A millennium of macroeconomic data", which has central government interest and defence for the UK back to the 19th century but is not used because its terms allow only personal or internal non-commercial use unless the Bank grants permission (see Source and licence). The Office for Budget Responsibility's public finances databank refused scripted access (a Cloudflare challenge), so ONS series are used for UK interest instead.

## Coverage and caveats

- **Definitions differ, and the differences are large for the US.** In 2024 US interest was 4.0% of GDP on the IMF series, 4.7% on OECD's general government measure (all levels of government, gross) and 3.0% on the federal budget's net interest (net of interest the government receives, central government only). Defence was 3.4% by SIPRI and 3.0% by the budget's national defense line. Compare countries on one series; compare the US with its own budget on the OMB pair.
- **Central or general government.** The IMF series is general government where available and otherwise central, not recorded per country here; the OECD series is general government; OMB and ONS are central government. In 2024 the IMF and OECD figures differ by less than 0.1 percentage point for the UK (2.84 and 2.85), France (2.06 and 2.05), Germany (1.06 and 1.05) and Italy (3.89 and 3.87), and by more for Japan (1.5% and 1.2%) and the US (4.0% and 4.7%).
- **Gross or net interest.** OECD's D41 is interest payable; ONS and OMB are net of interest received. The IMF label says only "interest paid on public debt".
- **Calendar and fiscal years.** SIPRI spreads financial-year spending evenly across calendar years, except that its US figures are for the fiscal year. OMB series are federal fiscal years, ending 30 September (30 June before the 1976 transition quarter, which is left out). A fiscal 2026 ratio uses an OMB GDP estimate and is marked `provisional`.
- **Military spending is not the national defence budget.** SIPRI adds items some budgets leave out (paramilitary forces, military pensions, military aid). Its UK series moved to a resource-accounting basis in 2001 and was revised in 2021.
- **Germany before 1990 is West Germany** in SIPRI's series (East Germany has its own row). Local currency for euro countries is restated in euros back to 1949; for Turkey, in the latest lira, so early values are tiny.
- **Gaps.** Russia has IMF interest for 1885-1912, a few years from 1928 to 1933 and from 1998 only, and SIPRI military spending from 1992 only. The Soviet Union has no interest series and no share of GDP, only four years of military spending in roubles.
- **Estimates in SIPRI.** 284 rows in `series.csv` carry SIPRI's estimate or uncertain flag, mostly before 2000.
- **Why 20 countries.** These are the countries where the IMF and SIPRI series both run long and which matter to the comparison (the G7, other large and Cold War-relevant economies); the IMF series covers about 150 countries and SIPRI over 160, so the set can be extended from the archive.

## Source and licence

Mixed terms; every series carries its source and definition. Please credit each source you use.

- **IMF interest** (`imf-pfmh`): International Monetary Fund, Public Finances in Modern History database, indicator `ie`, DataMapper API, https://www.imf.org/external/datamapper/datasets/FPP (last modified December 2025). The IMF's Special Terms for Statistical Data (https://www.imf.org/en/About/copyright-and-terms) say: "Users may download, extract, copy, create derivative works, publish, distribute, and use Data obtained from IMF Sites subject to these conditions", including attribution, no alteration of the data's nature and a stated note of any material transformation (here: none beyond selecting 20 countries). "For any potential commercial reuse of IMF Data, email copyright@imf.org to request permission." The IMF "prohibits bulk download of information by automated technology without explicit permission": this snapshot made three requests, and the IMF does not permit use of its content to train large language models without permission.
- **SIPRI military spending** (`sipri`): SIPRI Military Expenditure Database 1949-2025, https://www.sipri.org/databases/milex. Terms (https://www.sipri.org/databases/terms): fair use is "the excerption of SIPRI copyrighted material for such purposes as criticism, comment, news reporting, teaching, scholarship or research in which the use is for non-commercial purposes; and the reproduction of less than 10 per cent of a published data set", and "Use of SIPRI copyrighted material for commercial purposes must be authorized and will normally require the payment of a reasonable royalty." Please credit the SIPRI Military Expenditure Database, https://www.sipri.org/databases/milex. Fair use is conditional on both non-commercial use and reproducing less than 10 per cent of a published data set; this dataset reproduces the share-of-GDP and local-currency sheets for 21 of the 167 entities SIPRI covers, about 13% by country count, so DataHub publishes it as a deliberate decision to host semi-closed sources, for non-commercial use, and will change or remove the SIPRI series if SIPRI asks.
- **OECD** (`oecd-d41`): OECD annual national accounts, OECD Data Explorer. Our understanding is that OECD's data terms permit reuse and redistribution with attribution (https://www.oecd.org/en/about/terms-conditions.html, which refused scripted access with HTTP 403 and is not archived); the CC BY 4.0 label here is our reading, not an OECD designation. Credit: OECD.
- **US federal budget** (`omb-*`): OMB Historical Tables and the Treasury Monthly Treasury Statement, via the Core dataset `us-federal-outlays-by-function`. The White House copyright page says: "Pursuant to federal law, government-produced materials appearing on this site are not copyright protected."
- **UK** (`ons-net-interest`): Office for National Statistics, series NMFX and YBHA. "Most content on this website is subject to Crown copyright protection and is published under the Open Government Licence (OGL)." Contains public sector information licensed under the Open Government Licence v3.0.
- **Not used:** the Bank of England's millennium spreadsheet. Its legal page says: "You may [...] download, display or print the Resources for personal use or internal use within an individual organisation for non-commercial purposes. The Bank typically grants permission for non-commercial re-use of the Resources", so redistribution needs the Bank's permission.

Rebuild: `node scripts/fetch.mjs` then `node scripts/build.mjs` (Node 18 or later, no dependencies; the OECD requests go through `curl`). `node scripts/recompute.mjs` prints every number quoted above from the CSVs. Every request sends the house User-Agent. See `archive/PROVENANCE.md` for what was fetched, hashes and the terms pages as retrieved.
