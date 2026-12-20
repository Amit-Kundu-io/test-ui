/** npm run build -- --manifest && node scripts/check-design-chunks.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const root = "index.html",
  guest = "src/Guest.jsx",
  team = "src/Team.jsx";
const modules = Object.keys(manifest).filter(
  (key) => key.startsWith("src/guest/designs/") && key.endsWith("/index.jsx"),
);
for (const expected of ["legacy", "cafe", "royal", "street"])
  assert.ok(modules.includes("src/guest/designs/" + expected + "/index.jsx"));
function staticGraph(key, seen = new Set()) {
  if (seen.has(key)) return seen;
  assert.ok(manifest[key], "Missing manifest key: " + key);
  seen.add(key);
  for (const dependency of manifest[key].imports || [])
    staticGraph(dependency, seen);
  return seen;
}
const bytes = (key) =>
  gzipSync(readFileSync("dist/" + manifest[key].file)).length;
assert.ok(manifest[root].dynamicImports.includes(guest));
assert.ok(manifest[root].dynamicImports.includes(team));
for (const k of [root, guest, team]) {
  const graph = staticGraph(k);
  for (const d of modules)
    assert.ok(!graph.has(d), k + " statically loads design " + d);
}
assert.ok(!staticGraph(guest).has(team));
assert.ok(!staticGraph(team).has(guest));
for (const d of modules) {
  const graph = staticGraph(d);
  for (const other of modules) if (other !== d) assert.ok(!graph.has(other));
  assert.ok(!graph.has(team));
  assert.ok(manifest[d].isDynamicEntry);
  const guestFiles = new Set([...staticGraph(guest), ...graph]);
  const gzip = [...guestFiles].reduce((n, k) => n + bytes(k), 0);
  console.log(
    d.split("/").at(-2) +
      ": " +
      (gzip / 1000).toFixed(2) +
      " kB gzip guest JS incl shared runtime and dependencies",
  );
}
console.log(
  "PASS: Staff/guest routes and all registered design entries load independently.",
);
