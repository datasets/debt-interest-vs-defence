// Download every source into archive/ and record each file in archive/sources.json.
//   node scripts/fetch.mjs        (Node 18+, no dependencies; OECD requests go through curl)
//
// Sources (see archive/PROVENANCE.md for terms):
//   IMF   Public Finances in Modern History, interest paid on public debt (DataMapper API `ie`)
//   SIPRI Military Expenditure Database workbook (share of GDP, local currency)
//   OECD  National accounts: general government interest (D41) and GDP, national currency (SDMX)
//   OMB   Historical Table 10.1 (GDP, fiscal years) for the US
//   ONS   Central government net interest payable (NMFX) and GDP (YBHA)
// Frozen snapshot: run once. Every request sends the house User-Agent. Nothing works around a block.
// IMF prohibits automated bulk download without permission, so the IMF part is exactly three
// requests (one indicator, its metadata, the terms page).
import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = join(ROOT, "archive");
const UA = "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)";
// OECD countries among the ones in the dataset (IND, RUS, BRA are not OECD members).
export const OECD_COUNTRIES = ["USA", "GBR", "FRA", "JPN", "DEU", "ITA", "CAN", "AUS", "ESP", "NLD", "SWE", "NOR", "KOR", "ISR", "TUR", "POL", "GRC"];

const sha = (b) => createHash("sha256").update(b).digest("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const retrieved = new Date().toISOString().slice(0, 10);
mkdirSync(ARCHIVE, { recursive: true });
const out = [];
const save = (name, buf, url, note) => {
  writeFileSync(join(ARCHIVE, name), buf);
  out.push({ file: name, url, retrieved, bytes: buf.length, sha256: sha(buf), ...(note ? { note } : {}) });
  console.log(`${name}: ${buf.length} bytes`);
};
const get = async (url) => {
  const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
};
const emptyScripts = (buf) => Buffer.from(buf.toString("utf8").replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, "$1$2"), "utf8");
// OECD SDMX through curl (Node's fetch gets HTTP 500 on larger files), with back-off.
const curl = async (url, accept) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return execFileSync("curl", ["-sS", "--fail", "-A", UA, "-H", `Accept: ${accept}`, url], { maxBuffer: 1 << 28 });
    } catch (e) {
      if (attempt >= 6) throw new Error(`${url}: ${e.message}`);
      await sleep(15000 * attempt);
    }
  }
};

// Optional argument: run one part only (imf, sipri, oecd, omb, ons, boe).
const ONLY = process.argv[2];
const want = (p) => !ONLY || ONLY === p;

// 1. IMF: three requests
if (want("imf")) {
  const API = "https://www.imf.org/external/datamapper/api/v1";
  const ie = await get(`${API}/ie`);
  const j = JSON.parse(ie.toString("utf8"));
  if (Object.keys(j?.values?.ie ?? {}).length < 100) throw new Error("IMF ie payload has too few countries");
  save("imf-pfmh-ie.json", ie, `${API}/ie`, "Interest paid on public debt, percent of GDP, every country in the IMF payload");
  await sleep(1000);
  save("imf-indicators.json", await get(`${API}/indicators`), `${API}/indicators`, "indicator metadata (label, source, last-modified)");
  await sleep(1000);
  save("imf-copyright-and-terms.html", emptyScripts(await get("https://www.imf.org/en/about/copyright-and-terms")), "https://www.imf.org/en/about/copyright-and-terms", "script blocks emptied");
}

// 2. SIPRI workbook, database page and terms
if (want("sipri")) {
  const BASE = "https://www.sipri.org";
  const page = await get(`${BASE}/databases/milex`);
  const link = [...page.toString("utf8").matchAll(/href="([^"]*SIPRI-Milex-data-[^"]*\.xlsx)"/g)].map((m) => m[1])[0];
  if (!link) throw new Error("No SIPRI-Milex-data-*.xlsx link on the database page");
  const url = new URL(link, BASE).href;
  const x = await get(url);
  if (x.subarray(0, 4).toString("hex") !== "504b0304" || x.length < 300000) throw new Error("SIPRI workbook looks wrong");
  save("sipri-milex-database.xlsx", x, url);
  save("sipri-milex-page.html", emptyScripts(page), `${BASE}/databases/milex`, "script blocks emptied");
  save("sipri-terms-and-conditions.html", emptyScripts(await get(`${BASE}/databases/terms`)), `${BASE}/databases/terms`, "script blocks emptied");
  save("sipri-sources-and-methods.html", emptyScripts(await get(`${BASE}/databases/milex/sources-and-methods`)), `${BASE}/databases/milex/sources-and-methods`, "script blocks emptied; the definition of military expenditure");
}

// 3. OECD SDMX (general government D41 in national currency, GDP in national currency)
if (want("oecd")) {
  const API = "https://sdmx.oecd.org/public/rest/data";
  const accept = "application/vnd.sdmx.data+csv;labels=both";
  const list = OECD_COUNTRIES.join("+");
  const d41 = `${API}/OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_EXP,/A.${list}.S13...D41.......`;
  save("oecd-d41-general-government.csv", await curl(d41, accept), d41, "Table 12 (expenditure), D41 interest, sector S13, every unit and price base the table holds");
  await sleep(15000);
  const gdp = `${API}/OECD.SDD.NAD,DSD_NAMAIN10@DF_TABLE1_EXPENDITURE,/A.${list}.S1..B1GQ....XDC.V..`;
  save("oecd-gdp-national-currency.csv", await curl(gdp, accept), gdp, "Table 1, B1GQ gross domestic product, national currency, current prices");
  await sleep(15000);
  const dfl = "https://sdmx.oecd.org/public/rest/dataflow/OECD.SDD.NAD/DSD_NASEC10@DF_TABLE12_EXP/latest?references=none";
  save("oecd-table12-exp-dataflow.xml", await curl(dfl, "application/xml"), dfl, "dataflow record (title, version)");
}

// 4. OMB Historical Table 10.1 (GDP) and the White House copyright page
if (want("omb")) {
  const u = "https://www.whitehouse.gov/wp-content/uploads/2026/04/hist10z1_fy2027.xlsx";
  save("omb-hist10z1-fy2027.xlsx", await get(u), u, "Table 10.1, Gross Domestic Product and Deflators");
  const c = "https://www.whitehouse.gov/copyright/";
  save("whitehouse-copyright.html", emptyScripts(await get(c)), c, "script blocks emptied");
}

// 5. ONS time series (Open Government Licence) and terms
if (want("ons")) {
  const G = "https://www.ons.gov.uk/generator?format=csv&uri=";
  const nmfx = `${G}/economy/governmentpublicsectorandtaxes/publicsectorfinance/timeseries/nmfx/pusf`;
  const ybha = `${G}/economy/grossdomesticproductgdp/timeseries/ybha/pn2`;
  save("ons-nmfx-cg-net-interest.csv", await get(nmfx), nmfx, "CG: Current expenditure: Net Interest payable, GBP million, annual (calendar year) and quarterly");
  await sleep(1000);
  save("ons-ybha-gdp.csv", await get(ybha), ybha, "GDP at market prices, current prices, GBP million, annual (calendar year) and quarterly");
  await sleep(1000);
  const t = "https://www.ons.gov.uk/help/termsandconditions";
  try { save("ons-terms.html", emptyScripts(await get(t)), t, "script blocks emptied"); } catch (e) { console.warn(`ons-terms.html: ${e.message}`); }
}

// 6. Bank of England terms (why its millennium spreadsheet is not used)
if (want("boe")) {
  const t = "https://www.bankofengland.co.uk/legal";
  try { save("boe-legal.html", emptyScripts(await get(t)), t, "script blocks emptied; the Bank's re-use terms, kept because the millennium dataset is NOT used"); } catch (e) { console.warn(`boe-legal.html: ${e.message}`); }
}

const srcPath = join(ARCHIVE, "sources.json");
const prev = existsSync(srcPath) ? JSON.parse(readFileSync(srcPath, "utf8")) : [];
const names = new Set(out.map((o) => o.file));
writeFileSync(srcPath, JSON.stringify([...prev.filter((p) => !names.has(p.file)), ...out], null, 2) + "\n");
