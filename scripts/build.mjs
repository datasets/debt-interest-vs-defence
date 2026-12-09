// Build data/*.csv from the archived sources.
//   node scripts/build.mjs        (no dependencies; Node 18+)
//
// Outputs
//   data/series.csv      every series, long: one row per country, year and series, with source and definition
//   data/comparison.csv  the default comparison: IMF interest vs SIPRI military spending, both % of GDP
//   data/countries.csv   one row per country: coverage and SIPRI's notes
// The build stops if any check fails, so a reshaped or truncated source can never replace the data.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readSheet, readSheetStyled } from "./xlsx.mjs";
import { parseCSV, toCSV } from "./csv.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const A = (f) => join(ROOT, "archive", f);
const OUT = join(ROOT, "data");
mkdirSync(OUT, { recursive: true });

// [iso3, our name, SIPRI name]
const COUNTRIES = [
  ["USA", "United States", "United States of America"], ["GBR", "United Kingdom", "United Kingdom"],
  ["FRA", "France", "France"], ["JPN", "Japan", "Japan"], ["DEU", "Germany", "Germany"], ["ITA", "Italy", "Italy"],
  ["CAN", "Canada", "Canada"], ["AUS", "Australia", "Australia"], ["ESP", "Spain", "Spain"],
  ["NLD", "Netherlands", "Netherlands"], ["SWE", "Sweden", "Sweden"], ["NOR", "Norway", "Norway"],
  ["KOR", "South Korea", "Korea, South"], ["ISR", "Israel", "Israel"], ["TUR", "Turkey", "Türkiye"],
  ["POL", "Poland", "Poland"], ["GRC", "Greece", "Greece"], ["IND", "India", "India"], ["RUS", "Russia", "Russia"],
  ["BRA", "Brazil", "Brazil"], ["SUN", "Soviet Union", "USSR"],
];
const NAME = Object.fromEntries(COUNTRIES.map(([i, n]) => [i, n]));

// Currency of SIPRI's local-currency sheet as an ISO 4217 code (SIPRI names the currency only in words).
// SUR is the retired code for the Soviet rouble.
const CUR = { USA: "USD", GBR: "GBP", FRA: "EUR", DEU: "EUR", ITA: "EUR", ESP: "EUR", NLD: "EUR", GRC: "EUR", JPN: "JPY", CAN: "CAD", AUS: "AUD", SWE: "SEK", NOR: "NOK", KOR: "KRW", ISR: "ILS", TUR: "TRY", POL: "PLN", IND: "INR", RUS: "RUB", BRA: "BRL", SUN: "SUR" };

// ---- source and definition texts (one per series) --------------------------------------------
const SERIES = {
  "imf-pfmh": {
    measure: "interest", level: "general or central government", basis: "calendar year (as compiled by the IMF)",
    source: "IMF, Public Finances in Modern History database (Mauro, Romeu, Binder and Zaman; extended by Xueqi Li), indicator 'ie', DataMapper API, dataset last modified December 2025",
    definition: "Interest paid on public debt as a percentage of GDP. The IMF's appendix says the database reports general government where available and marks the sector (central or general government) with dummy variables that the DataMapper API does not carry, so the level is not recorded per country here; history is compiled from national sources, recent years from the IMF World Economic Outlook and Global Debt Database. A flow of interest expense, not the debt itself.",
  },
  "oecd-d41": {
    measure: "interest", level: "general government", basis: "calendar year",
    source: "OECD, annual national accounts, Table 12 main aggregates of general government (D41 interest) and Table 1 GDP (B1GQ), national currency, current prices; ratio computed here",
    definition: "National accounts transaction D41, interest payable by general government (central, state, local and social security), divided by GDP. Computed as D41 divided by B1GQ in national currency.",
  },
  "omb-net-interest": {
    measure: "interest", level: "central (federal) government", basis: "fiscal year (ends 30 September; 30 June before the 1976 transition quarter)",
    source: "US Office of Management and Budget, Historical Tables FY2027 (Table 3.2 function 900) and US Treasury Monthly Treasury Statement for FY2026, via the Core dataset us-federal-outlays-by-function; GDP from OMB Table 10.1",
    definition: "Net interest outlays of the US federal government (budget function 900): interest on Treasury debt securities, net of the interest the government receives (for example on trust fund balances). Divided by OMB's fiscal-year GDP.",
  },
  "ons-net-interest": {
    measure: "interest", level: "central government", basis: "calendar year",
    source: "UK Office for National Statistics, series NMFX (central government current expenditure: net interest payable) and YBHA (GDP at current market prices), Open Government Licence",
    definition: "Interest payable by UK central government less interest it receives, in pounds million, divided by GDP at current market prices. Excludes local government and public corporations.",
  },
  "sipri": {
    measure: "defence", level: "all government (SIPRI's own definition)", basis: "calendar year (financial-year spending spread evenly across calendar years)",
    source: "SIPRI Military Expenditure Database, 1949-2025 (revised 27 April 2026): sheets 'Share of GDP' and 'Local currency calendar years'",
    definition: "SIPRI military expenditure: all current and capital spending on armed forces (including peacekeeping), defence ministries, paramilitary forces judged trained and equipped for military operations, and military space activities, including personnel, operations, procurement, military R&D, military infrastructure and military aid given. Excludes civil defence and spending on past military activities such as veterans' benefits. Earlier years rest more on secondary sources (IMF Government Finance Statistics, UN Statistical Yearbook, NATO).",
  },
  "omb-national-defense": {
    measure: "defence", level: "central (federal) government", basis: "fiscal year (ends 30 September; 30 June before the 1976 transition quarter)",
    source: "US Office of Management and Budget, Historical Tables FY2027 (Table 3.2 function 050) and US Treasury Monthly Treasury Statement for FY2026, via the Core dataset us-federal-outlays-by-function; GDP from OMB Table 10.1",
    definition: "National defense outlays of the US federal government (budget function 050): the Defense Department's military activities, atomic energy defense work and other defense-related activities. Divided by OMB's fiscal-year GDP.",
  },
};

const rows = []; // series rows
const add = (r) => rows.push(r);
const round = (x, d) => (x === "" || x === null || Number.isNaN(x) ? "" : Math.round(x * 10 ** d) / 10 ** d);

// ---- IMF interest ------------------------------------------------------------------------
const ie = JSON.parse(readFileSync(A("imf-pfmh-ie.json"), "utf8")).values.ie;
for (const [iso] of COUNTRIES) {
  const s = ie[iso];
  if (!s) continue;
  for (const [y, v] of Object.entries(s)) {
    if (typeof v !== "number") continue;
    add({ iso3: iso, year: +y, series: "imf-pfmh", pct_gdp: round(v, 4), local_million: "", currency: "", status: "actual" });
  }
}

// ---- SIPRI defence -----------------------------------------------------------------------
const SIPRI = A("sipri-milex-database.xlsx");
const sipriNotes = {};
function sipriSheet(name, noteCol, currencyCol) {
  const { rows: sr, colour } = readSheetStyled(SIPRI, name);
  const h = sr.findIndex((r) => r[0] === "Country");
  if (h < 0) throw new Error(`no header row in ${name}`);
  const years = {};
  sr[h].forEach((c, i) => { if (/^\d{4}$/.test(String(c).trim())) years[i] = +String(c).trim(); });
  const out = {};
  for (let r = h + 1; r < sr.length; r++) {
    const row = sr[r];
    const hit = COUNTRIES.find(([, , sn]) => sn === row[0]);
    if (!hit) continue;
    const iso = hit[0];
    if (out[iso]) throw new Error(`duplicate SIPRI row for ${row[0]} in ${name}`);
    out[iso] = { currency: currencyCol >= 0 ? String(row[currencyCol]).trim() : "", values: {} };
    if (noteCol >= 0) sipriNotes[iso] = String(row[noteCol] ?? "").trim();
    for (const [i, y] of Object.entries(years)) {
      const v = row[i];
      if (typeof v !== "number") continue;
      const c = colour?.[r]?.[i] || "";
      out[iso].values[y] = { v, status: c === "blue" ? "estimate" : c === "red" ? "uncertain" : "actual" };
    }
  }
  return out;
}
const share = sipriSheet("Share of GDP", 1, -1);
const local = sipriSheet("Local currency calendar years", 2, 1);
for (const [iso] of COUNTRIES) {
  const sh = share[iso]?.values ?? {};
  const lc = local[iso]?.values ?? {};
  const cur = CUR[iso];
  const word = local[iso]?.currency;
  if (word && !/^(dollars?|us dollars|euro|yen|pounds|roubles|kroner|liras|won|shekels|zlotys|rupees|reais)$/i.test(word)) throw new Error(`unexpected SIPRI currency ${word} for ${iso}`);
  const years = new Set([...Object.keys(sh), ...Object.keys(lc)].map(Number));
  for (const y of [...years].sort((a, b) => a - b)) {
    const s = sh[y], l = lc[y];
    add({
      iso3: iso, year: y, series: "sipri", pct_gdp: s ? round(s.v * 100, 4) : "",
      local_million: l ? round(l.v / 1e6, 3) : "", currency: cur,
      status: (s ?? l).status,
    });
  }
}

// ---- OECD D41 and GDP --------------------------------------------------------------------
function oecdRows(file) {
  const { header, records } = parseCSV(readFileSync(A(file), "utf8"));
  const key = (h) => header.find((c) => c.split(":")[0] === h);
  const g = (r, h) => String(r[key(h)] ?? "").split(":")[0].trim();
  return records.map((r) => ({
    iso: g(r, "REF_AREA"), year: +g(r, "TIME_PERIOD"), v: +r[key("OBS_VALUE")], unit: g(r, "UNIT_MEASURE"), price: g(r, "PRICE_BASE"),
    mult: g(r, "UNIT_MULT"), cur: g(r, "CURRENCY"), obs: g(r, "OBS_STATUS"), sector: g(r, "SECTOR"), trans: g(r, "TRANSACTION"),
  }));
}
{
  const d41 = oecdRows("oecd-d41-general-government.csv").filter((r) => r.unit === "XDC" && r.price === "V" && r.sector === "S13" && r.trans === "D41");
  const gdp = oecdRows("oecd-gdp-national-currency.csv").filter((r) => r.unit === "XDC" && r.price === "V" && r.trans === "B1GQ");
  const G = new Map(gdp.map((r) => [`${r.iso}|${r.year}`, r]));
  const seen = new Set();
  for (const r of d41) {
    if (!NAME[r.iso]) continue;
    const k = `${r.iso}|${r.year}`;
    if (seen.has(k)) throw new Error(`duplicate OECD D41 ${k}`);
    seen.add(k);
    const g = G.get(k);
    if (r.mult !== "6") throw new Error(`unexpected unit multiplier ${r.mult} for ${k}`);
    if (g && (g.mult !== "6" || g.cur !== r.cur)) throw new Error(`GDP unit or currency differs from D41 for ${k}`);
    const status = r.obs === "P" || r.obs === "E" || (g && (g.obs === "P" || g.obs === "E")) ? "provisional" : "actual";
    add({ iso3: r.iso, year: r.year, series: "oecd-d41", pct_gdp: g ? round((r.v / g.v) * 100, 4) : "", local_million: r.v, currency: r.cur, status });
  }
}

// ---- US: OMB outlays and GDP (fiscal years) ------------------------------------------------
{
  const gdpRows = readSheet(A("omb-hist10z1-fy2027.xlsx"), "Table");
  const gdp = {}, gdpEst = {};
  for (const r of gdpRows) {
    const m = /^(\d{4})( estimate)?$/.exec(String(r[0]).trim());
    if (m && typeof r[1] === "number") { gdp[+m[1]] = r[1] * 1000; gdpEst[+m[1]] = !!m[2]; } // GDP is in billions of dollars -> millions
  }
  const { records } = parseCSV(readFileSync(A("us-outlays-extract.csv"), "utf8"));
  const seen = new Set();
  for (const r of records) {
    if (r.period !== "FY") continue;
    const y = +r.fiscal_year;
    if (r.status !== "actual") continue; // OMB projections are not history
    const series = r.function_code === "900" ? "omb-net-interest" : r.function_code === "050" ? "omb-national-defense" : null;
    if (!series) throw new Error(`unexpected function ${r.function_code}`);
    const k = `${series}|${y}`;
    if (seen.has(k)) throw new Error(`duplicate ${k}`);
    seen.add(k);
    const out = +r.outlays_million_usd;
    if (gdp[y] === undefined) throw new Error(`no OMB GDP for ${y}`);
    add({ iso3: "USA", year: y, series, pct_gdp: round((out / gdp[y]) * 100, 4), local_million: out, currency: "USD", status: gdpEst[y] ? "provisional" : "actual" });
  }
}

// ---- UK: ONS net interest and GDP (calendar years) ------------------------------------------
{
  const annual = (file) => {
    const m = {};
    for (const line of readFileSync(A(file), "utf8").split("\n")) {
      const x = /^"(\d{4})","([\d.]+)"$/.exec(line.trim());
      if (x) m[+x[1]] = +x[2];
    }
    return m;
  };
  const nmfx = annual("ons-nmfx-cg-net-interest.csv"), ybha = annual("ons-ybha-gdp.csv");
  for (const [ys, v] of Object.entries(nmfx)) {
    const y = +ys;
    add({ iso3: "GBR", year: y, series: "ons-net-interest", pct_gdp: ybha[y] ? round((v / ybha[y]) * 100, 4) : "", local_million: v, currency: "GBP", status: "actual" });
  }
}

// ---- assemble series.csv ----------------------------------------------------------------------
const order = Object.fromEntries(COUNTRIES.map(([i], n) => [i, n]));
rows.sort((a, b) => order[a.iso3] - order[b.iso3] || SERIES[a.series].measure.localeCompare(SERIES[b.series].measure) || a.series.localeCompare(b.series) || a.year - b.year);
const seriesCols = ["country", "iso3", "year", "measure", "series", "pct_gdp", "local_million", "currency", "government_level", "year_basis", "status", "source", "definition"];
const full = rows.map((r) => ({ country: NAME[r.iso3], ...r, measure: SERIES[r.series].measure, government_level: SERIES[r.series].level, year_basis: SERIES[r.series].basis, source: SERIES[r.series].source, definition: SERIES[r.series].definition }));
{
  const seen = new Set();
  for (const r of full) {
    const k = `${r.iso3}|${r.year}|${r.series}`;
    if (seen.has(k)) throw new Error(`duplicate series row ${k}`);
    seen.add(k);
    if (r.pct_gdp !== "" && (r.pct_gdp < 0 || r.pct_gdp > 100)) throw new Error(`implausible share ${k}: ${r.pct_gdp}`);
    if (r.pct_gdp === "" && r.local_million === "") throw new Error(`empty row ${k}`);
  }
}
writeFileSync(join(OUT, "series.csv"), toCSV(seriesCols, full));

// ---- comparison.csv: IMF interest against SIPRI military spending --------------------------------------
const get = (iso, series) => {
  const m = {};
  for (const r of full) if (r.iso3 === iso && r.series === series && r.pct_gdp !== "") m[r.year] = r;
  return m;
};
const cmp = [];
for (const [iso] of COUNTRIES) {
  const I = get(iso, "imf-pfmh"), D = get(iso, "sipri");
  const years = [...new Set([...Object.keys(I), ...Object.keys(D)].map(Number))].sort((a, b) => a - b);
  for (const y of years) {
    const i = I[y], d = D[y];
    cmp.push({
      country: NAME[iso], iso3: iso, year: y,
      interest_pct_gdp: i ? i.pct_gdp : "", defence_pct_gdp: d ? d.pct_gdp : "",
      interest_minus_defence_pp: i && d ? round(i.pct_gdp - d.pct_gdp, 4) : "",
      interest_exceeds_defence: i && d ? String(i.pct_gdp > d.pct_gdp) : "",
      interest_series: i ? "imf-pfmh" : "", defence_series: d ? "sipri" : "",
      defence_status: d ? d.status : "",
      interest_source: i ? SERIES["imf-pfmh"].source : "", interest_definition: i ? SERIES["imf-pfmh"].definition : "",
      defence_source: d ? SERIES.sipri.source : "", defence_definition: d ? SERIES.sipri.definition : "",
    });
  }
}
const cmpCols = ["country", "iso3", "year", "interest_pct_gdp", "defence_pct_gdp", "interest_minus_defence_pp", "interest_exceeds_defence", "interest_series", "defence_series", "defence_status", "interest_source", "interest_definition", "defence_source", "defence_definition"];
writeFileSync(join(OUT, "comparison.csv"), toCSV(cmpCols, cmp));

// ---- countries.csv -------------------------------------------------------------------------------
const { rows: fn } = { rows: readSheet(SIPRI, "Footnotes") };
const FOOT = {};
for (const r of fn) if (typeof r[0] === "number") FOOT[r[0]] = String(r[2] ?? "").trim();
const SYMBOLS = {};
for (const r of fn) if (["†", "‡", "§", "¶", "‖"].includes(r[0])) SYMBOLS[r[0]] = String(r[1]).trim();
const NOTES = {
  USA: "SIPRI's US figures are for the fiscal year (1 October to 30 September). IMF interest is a general measure that runs above OMB's net interest on the federal budget (2024: 3.95% of GDP against 3.04%); OECD's general government figure is higher still (4.72%). The OMB series are the ones to use for the federal budget.",
  GBR: "IMF interest and ONS central government net interest agree closely in recent years (2024: 2.84% and 2.82% of GDP) and the ONS series starts in 1946. SIPRI's UK series was revised in 2021 and moved to a resource-accounting basis in 2001.",
  FRA: "IMF and OECD interest agree to a tenth of a point since 1995. SIPRI's French series is revised back to 1949 (Gendarmerie).",
  JPN: "OECD general government interest starts only in 2005; the IMF series runs from 1875 and is higher than OECD's in the years both cover (2024: 1.49% against 1.23%). SIPRI's Japan excludes military pensions.",
  DEU: "SIPRI's Germany is West Germany before 1990 (the workbook lists East Germany on a separate row).",
  RUS: "SIPRI has Russia from 1992 only; the IMF has Russian interest only for 1885 to 1912, a few years around 1930, and 1998 onwards (nothing for the Soviet years).",
  SUN: "SIPRI has Soviet military spending in current roubles for 1987 to 1990 only and no share of GDP; the database gives no total for the Soviet Union before 1988. No interest series.",
  TUR: "SIPRI expresses all Turkish local currency figures in the latest lira, so early values are tiny. OECD has no general government interest for Turkey in this table.",
};
const cc = [];
for (const [iso] of COUNTRIES) {
  const span = (series, col) => {
    const ys = full.filter((r) => r.iso3 === iso && r.series === series && (r[col] !== "" || (series === "sipri" && r.local_million !== ""))).map((r) => r.year);
    return ys.length ? [Math.min(...ys), Math.max(...ys)] : ["", ""];
  };
  const [i0, i1] = span("imf-pfmh", "pct_gdp"), [d0, d1] = span("sipri", "pct_gdp");
  const note = sipriNotes[iso] ?? "";
  const parts = [];
  for (const ch of note) if (SYMBOLS[ch]) parts.push(SYMBOLS[ch]);
  for (const n of note.match(/\d+/g) ?? []) if (FOOT[n]) parts.push(FOOT[n]);
  cc.push({
    country: NAME[iso], iso3: iso, comparability_note: NOTES[iso] ?? "",
    imf_interest_first_year: i0, imf_interest_last_year: i1, sipri_defence_first_year: d0, sipri_defence_last_year: d1,
    other_series: [...new Set(full.filter((r) => r.iso3 === iso && !["imf-pfmh", "sipri"].includes(r.series)).map((r) => r.series))].join(" "),
    sipri_note: parts.join(" "),
  });
}
writeFileSync(join(OUT, "countries.csv"), toCSV(["country", "iso3", "imf_interest_first_year", "imf_interest_last_year", "sipri_defence_first_year", "sipri_defence_last_year", "other_series", "comparability_note", "sipri_note"], cc));

// ---- checks ---------------------------------------------------------------------------------------
const need = (cond, msg) => { if (!cond) throw new Error(`check failed: ${msg}`); };
const val = (iso, series, y, col = "pct_gdp") => full.find((r) => r.iso3 === iso && r.series === series && r.year === y)?.[col];
need(cmp.length > 1500, `comparison has only ${cmp.length} rows`);
for (const [iso, , ] of COUNTRIES.filter(([i]) => i !== "SUN")) need(cmp.some((r) => r.iso3 === iso && r.interest_pct_gdp !== "" && r.defence_pct_gdp !== ""), `${iso} has no year with both`);
need(val("USA", "sipri", 2025) > 2 && val("USA", "sipri", 2025) < 5, "US SIPRI 2025 share out of range");
need(val("GBR", "imf-pfmh", 2024) > 1 && val("GBR", "imf-pfmh", 2024) < 6, "UK IMF 2024 interest out of range");
need(val("USA", "omb-net-interest", 2024, "local_million") === 879879, "OMB net interest FY2024");
need(val("GBR", "ons-net-interest", 2025, "local_million") === 97643, "ONS NMFX 2025");
need(full.filter((r) => r.series === "oecd-d41").length > 400, "OECD D41 rows");
console.log(`series.csv ${full.length} rows; comparison.csv ${cmp.length}; countries.csv ${cc.length}`);
