import {
  readFile,
  writeFile,
  mkdir,
  readdir,
  copyFile,
} from "node:fs/promises";
import { extname } from "node:path";
import { createHash } from "node:crypto";
import { build } from "esbuild";
const dir = "dist/client";
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "application/javascript",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
  ".webmanifest": "application/manifest+json",
  ".xml": "application/xml",
};
const files = (await readdir(dir, { recursive: true }))
  .map((file) => file.replaceAll("\\", "/"))
  .filter((f) => mime[extname(f)] && f !== "sw.js")
  .sort();
const hash = createHash("sha256");
const client = {};
for (const file of files) {
  const bytes = await readFile(dir + "/" + file);
  hash.update(file).update(bytes);
  client["/" + file] = [mime[extname(file)], bytes.toString("base64")];
}
const source = await readFile("scripts/service-worker.js", "utf8");
const sw = source
  .replace("__REV__", hash.update(source).digest("hex").slice(0, 14))
  .replace(
    /["']__ASSET_LIST__["']/,
    JSON.stringify(
      files
        .filter(
          (f) =>
            !f.endsWith(".jpg") && !f.endsWith(".txt") && !f.endsWith(".xml"),
        )
        .map((f) => (f === "index.html" ? "/" : "/" + f)),
    ),
  );
if (sw.includes("__ASSET_LIST__")) throw Error("Missing asset list");
await writeFile(dir + "/sw.js", sw);
client["/sw.js"] = [mime[".js"], Buffer.from(sw).toString("base64")];
// Provide a standalone Worker entry point even on hosts without a static asset binding.
await build({
  entryPoints: ["server/worker.ts"],
  outfile: "dist/server/index.js",
  bundle: true,
  format: "esm",
  target: "es2022",
  platform: "browser",
  conditions: ["worker", "workerd", "browser"],
  minify: true,
  inject: ["scripts/buffer.mjs"],
  define: {
    "process.env.NODE_ENV": '"production"',
    CLIENT: JSON.stringify(client),
  },
});
await mkdir("dist/.openai", { recursive: true });
try {
  await copyFile(".openai/hosting.json", "dist/.openai/hosting.json");
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
