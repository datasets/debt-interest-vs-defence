// Recompute every number quoted in README.md, PACK.md and datapackage.json from data/*.csv.
//   node scripts/recompute.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCSV } from "./csv.mjs";
const D = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const { records: S } = parseCSV(readFileSync(join(D, "series.csv"), "utf8"));
const { records: C } = parseCSV(readFileSync(join(D, "comparison.csv"), "utf8"));
const pc = (iso, ser) => Object.fromEntries(S.filter((r) => r.iso3 === iso && r.series === ser && r.pct_gdp !== "").map((r) => [r.year, +r.pct_gdp]));
const f = (x, d = 2) => (x === undefined ? "-" : x.toFixed(d));
const isos = [...new Set(C.map((r) => r.iso3))];

console.log("== Countries with both measures, by year: interest above defence / countries with both");
for (const y of [1960, 1970, 1980, 1990, 2000, 2010, 2020, 2024]) {
  let n = 0, t = 0;
  for (const iso of isos) { const m = C.find((r) => r.iso3 === iso && r.year === String(y)); if (m && m.interest_exceeds_defence !== "") { t++; if (m.interest_exceeds_defence === "true") n++; } }
  console.log(y, `${n}/${t}`);
}
console.log("== 2024, interest above defence: country interest/defence, start of the current unbroken run");
for (const iso of isos) {
  const m = C.find((r) => r.iso3 === iso && r.year === "2024");
  if (!m || m.interest_exceeds_defence === "") continue;
  let y = 2024; while (C.find((r) => r.iso3 === iso && r.year === String(y - 1))?.interest_exceeds_defence === "true") y--;
  console.log(iso, m.interest_exceeds_defence, `${m.interest_pct_gdp}/${m.defence_pct_gdp}`, m.interest_exceeds_defence === "true" ? `since ${y}` : "");
}
console.log("== Interest/defence % GDP at 1960, 1990 and latest (IMF interest 2024, SIPRI defence 2024 and 2025)");
for (const iso of ["USA", "GBR", "FRA", "JPN", "DEU", "ITA", "CAN"]) {
  const i = pc(iso, "imf-pfmh"), d = pc(iso, "sipri");
  console.log(iso, [1960, 1990, 2024].map((y) => `${y}: ${f(i[y])}/${f(d[y])}`).join("  "), `defence 2025: ${f(d[2025])}`);
}
console.log("== US federal budget (OMB, fiscal years): net interest / national defense % GDP");
const ni = pc("USA", "omb-net-interest"), nd = pc("USA", "omb-national-defense");
console.log([1953, 1960, 1990, 2000, 2010, 2020, 2023, 2024, 2025, 2026].map((y) => `${y}: ${f(ni[y])}/${f(nd[y])}`).join("  "));
console.log("years net interest above defense:", Object.keys(ni).filter((y) => nd[y] !== undefined && ni[y] > nd[y]).join(" "));
console.log("outlays $ million FY2024:", S.find((r) => r.series === "omb-net-interest" && r.year === "2024").local_million, S.find((r) => r.series === "omb-national-defense" && r.year === "2024").local_million);
console.log("== UK");
const ui = pc("GBR", "imf-pfmh"), ud = pc("GBR", "sipri"), uo = pc("GBR", "ons-net-interest"), ue = pc("GBR", "oecd-d41");
console.log([1950, 1953, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2024].map((y) => `${y}: ${f(ui[y])}/${f(ud[y])}`).join("  "));
console.log("ONS net interest:", [1950, 1960, 2024, 2025].map((y) => `${y}: ${f(uo[y])}`).join("  "), "OECD D41:", [2024, 2025].map((y) => `${y}: ${f(ue[y])}`).join("  "));
{
  const ys = Object.keys(ui).filter((y) => ud[y] !== undefined).map(Number).sort((a, b) => a - b);
  const runs = []; let s = null, p = null;
  for (const y of ys) { const t = ui[y] > ud[y]; if (t && s === null) s = y; if (!t && s !== null) { runs.push([s, p]); s = null; } p = y; }
  if (s !== null) runs.push([s, p]);
  console.log("UK years interest above defence (runs):", JSON.stringify(runs));
  console.log("UK defence peak:", Object.entries(ud).sort((a, b) => b[1] - a[1])[0], " UK interest peak (IMF):", Object.entries(ui).sort((a, b) => b[1] - a[1])[0], " 1815:", f(ui[1815]));
}
console.log("== Japan, France");
const ji = pc("JPN", "imf-pfmh"), jd = pc("JPN", "sipri");
console.log("JPN", [1973, 1990, 2000, 2024].map((y) => `${y}: ${f(ji[y])}/${f(jd[y])}`).join("  "));
const fi = pc("FRA", "imf-pfmh"), fd = pc("FRA", "sipri");
console.log("FRA", [1960, 1992, 2016, 2017, 2023, 2024].map((y) => `${y}: ${f(fi[y])}/${f(fd[y])}`).join("  "));
console.log("== 2025 latest: OECD general government interest (provisional) vs SIPRI defence");
for (const iso of ["USA", "GBR", "FRA", "DEU", "ITA", "CAN"]) console.log(iso, f(pc(iso, "oecd-d41")[2025]), f(pc(iso, "sipri")[2025]));
console.log("== Russia and the Soviet Union");
const ri = pc("RUS", "imf-pfmh"), rd = pc("RUS", "sipri");
console.log("RUS", [1992, 1998, 2000, 2010, 2024, 2025].map((y) => `${y}: ${f(ri[y])}/${f(rd[y])}`).join("  "));
console.log("IMF Russia interest years:", Object.keys(ri).filter((y) => +y > 1912).join(" "));
console.log("USSR rows:", S.filter((r) => r.iso3 === "SUN").map((r) => `${r.year} ${r.local_million} ${r.currency} pct=${r.pct_gdp}`).join("; "));
console.log("== Sizes");
console.log("series rows", S.length, "comparison rows", C.length, "countries", isos.length);
