import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = "frontend/src";
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".jsx") || p.endsWith(".js") ? [p] : []; });
const files = walk(root).filter((f) => !f.includes("/admin/") && !f.includes("/dashboard/") && !f.includes("/locales/"));
const keys = new Set();
const re = /\b(?:t|tr)\(\s*[`"]([a-zA-Z0-9_.-]+)[`"]/g;
for (const f of files) {
  const s = readFileSync(f, "utf8");
  let m; while ((m = re.exec(s))) if (m[1].includes(".")) keys.add(m[1]);
  const tm = /\b(?:t|tr)\(`([a-zA-Z0-9_-]+)\.\$\{[^}]+\}`\)/g;
  while ((m = tm.exec(s))) keys.add(m[1] + ".*");
}
const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? flat(v, p + k + ".") : [p + k]));
const locales = Object.fromEntries(["en", "rw", "fr"].map((l) => [l, new Set(flat(JSON.parse(readFileSync(`frontend/src/locales/${l}.json`, "utf8"))))]));
const words = new Set(flat(JSON.parse(readFileSync("frontend/src/locales/en.json", "utf8"))).filter((k) => k.startsWith("words.")).map((k) => k.slice(6)));
let bad = 0;
for (const l of Object.keys(locales)) for (const w of words) if (!locales[l].has("words." + w)) { console.log(`missing words.${w} in ${l}`); bad++; }
for (const k of keys) {
  for (const l of Object.keys(locales)) {
    const ok = k.endsWith(".*") ? [...locales[l]].some((x) => x.startsWith(k.slice(0, -1))) : locales[l].has(k);
    if (!ok) { console.log(`missing ${k} in ${l}`); bad++; }
  }
}
console.log(`checked ${keys.size} keys, ${bad} missing`);
process.exit(bad ? 1 : 0);
