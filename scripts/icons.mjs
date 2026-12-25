import sharp from "sharp";
import { readFile } from "node:fs/promises";
const svg = await readFile("public/mark.svg", "utf8");
for (const n of [180, 192, 512]) {
  const art =
    '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 156 156"><rect width="156" height="156" fill="#23112f"/><g transform="translate(14 14)">' +
    svg.replace(/^<svg[^>]*>/, "").replace("</svg>", "") +
    "</g></svg>";
  await sharp(Buffer.from(art))
    .resize(n)
    .png()
    .toFile("public/icon-" + n + ".png");
}
