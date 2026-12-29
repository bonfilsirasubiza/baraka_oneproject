// Merge new translation keys (stdin JSON: { en, rw, fr }) into the locale files.
// Existing keys are kept unless the same key is sent again.
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve("frontend/src/locales");
const raw = fs.readFileSync(0, "utf8").replace(/^\uFEFF/, "");
const input = JSON.parse(raw);

function merge(target, src) {
  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const next = target[k] && typeof target[k] === "object" ? target[k] : {};
      target[k] = merge(next, v);
    } else {
      target[k] = v;
    }
  }
  return target;
}

for (const lng of ["en", "rw", "fr"]) {
  if (!input[lng]) continue;
  const file = path.join(dir, `${lng}.json`);
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  merge(data, input[lng]);
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`${lng}: ${Object.keys(data).length} top-level groups`);
}
