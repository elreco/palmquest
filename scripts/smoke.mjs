import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import worker from "../dist/server/index.js";
const origin = "https://example.test";
const get = (path) =>
  worker.fetch(new Request(origin + path), { APP_URL: origin }, {});
const page = await (await get("/")).text();
assert.match(page, /lang="en"/);
assert.match(page, /GTA 6/);
const sw = await (await get("/sw.js")).text();
const files = JSON.parse(sw.match(/const shell\s*=\s*(\[.*\])/)[1]);
assert.ok(files.includes("/index.html"));
assert.ok(files.every((f) => !f.startsWith("/api/")));
for (const f of files) {
  const res = await get(f);
  assert.equal(res.status, 200, f);
  assert.ok(
    Buffer.from(await res.arrayBuffer()).equals(
      await readFile("dist/client" + f),
    ),
    f,
  );
}
assert.equal(
  (await get("/api/state")).headers.get("cache-control"),
  "private, no-store",
);
assert.equal((await get("/api/state")).status, 200);
for (const name of ["docs/index.html", "docs/fr/index.html"]) {
  const html = await readFile(name, "utf8");
  const info = JSON.parse(
    html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  );
  assert.equal(info["@graph"][2].mainEntity.length, 7);
  assert.ok(html.includes('hreflang="x-default"'));
  assert.equal((html.match(/<article /g) || []).length, 6);
}
console.log(
  files.length +
    " public PWA assets verified. Both guide pages have 6 mission ideas and 7 FAQ answers.",
);
