import sharp from "sharp";
import { openSync } from "fontkit";
import { readFile, mkdir, copyFile, writeFile } from "node:fs/promises";
const dest = "docs/assets";
await mkdir(dest, { recursive: true });
const source = "public/art/sunset.webp";
const face = openSync(
  "node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2",
);
const script = openSync(
  "node_modules/@fontsource/yellowtail/files/yellowtail-latin-400-normal.woff2",
);
const svg = (w, h, s) =>
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '" viewBox="0 0 ' +
      w +
      " " +
      h +
      '">' +
      s +
      "</svg>",
  );
function letters(text, font, x, y, size, color, track = 0, tilt = 0) {
  const scale = size / font.unitsPerEm;
  let offset = 0;
  const { glyphs, positions } = font.layout(text);
  const paths = glyphs
    .map((g, i) => {
      const p = positions[i];
      const s =
        '<path transform="translate(' +
        (offset + p.xOffset) +
        " " +
        p.yOffset +
        ')" d="' +
        g.path.toSVG() +
        '"/>';
      offset += p.xAdvance + track;
      return s;
    })
    .join("");
  return (
    '<g fill="' +
    color +
    '" transform="translate(' +
    x +
    " " +
    y +
    ") rotate(" +
    tilt +
    ") skewX(-5) scale(" +
    scale +
    " " +
    -scale +
    ')">' +
    paths +
    "</g>"
  );
}
const gradient =
  '<defs><linearGradient id="t"><stop stop-color="#130c2a" stop-opacity=".93"/><stop offset=".35" stop-color="#21112c" stop-opacity=".68"/><stop offset=".69" stop-color="#351235" stop-opacity="0"/></linearGradient><linearGradient id="hot" x2="0" y2="100%"><stop stop-color="#ffe29d"/><stop offset="1" stop-color="#ff709a"/></linearGradient></defs>';
const mark = (await readFile("public/mark.svg", "utf8"))
  .replace(/^<svg[^>]*>/, "")
  .replace("</svg>", "");
for (const [file, height] of [
  ["banner", 510],
  ["share", 630],
]) {
  const shift = height === 510 ? 0 : 60;
  const overlay = svg(
    1200,
    height,
    gradient +
      '<rect width="1200" height="' +
      height +
      '" fill="url(#t)"/><g transform="translate(0 ' +
      shift +
      ')"><g transform="translate(64 67) scale(.43)">' +
      mark +
      "</g>" +
      letters("REAL LIFE   /   CO-OP", face, 132, 104, 23, "#ffdea2", 170) +
      letters("PALMQUEST", face, 57, 276, 127, "#622349", 0) +
      letters("PALMQUEST", face, 57, 268, 127, "#ffefd8", 0) +
      letters("Side quests for two", script, 61, 379, 72, "url(#hot)", 0, -5) +
      letters(
        "OPEN SOURCE     +     EN  /  FR",
        face,
        66,
        447,
        17,
        "#ffe5df",
        200,
      ) +
      "</g>",
  );
  await sharp(source)
    .resize(1200, height, { position: "east" })
    .composite([{ input: overlay }])
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile(dest + "/" + file + ".jpg");
}
await copyFile(dest + "/share.jpg", "public/art/share.jpg");
await copyFile("public/mark.svg", dest + "/mark.svg");
const sprite = sharp("public/art/episodes.webp");
const { width, height } = await sprite.metadata();
for (let n = 0; n < 6; n++) {
  const side = Math.floor(Math.min(width / 3, height / 2)) - 10;
  const left = Math.round((((n % 3) + 0.5) * width) / 3 - side / 2);
  const top = Math.round(((Math.floor(n / 3) + 0.5) * height) / 2 - side / 2);
  await sprite
    .clone()
    .extract({ left, top, width: side, height: side })
    .resize(392, 392)
    .webp({ quality: 85 })
    .toFile(
      dest +
        "/" +
        ["coffee", "flowers", "movie", "sunset", "music", "pizza"][n] +
        ".webp",
    );
}
for (const [name, folder, file] of [
  ["Anton", "@fontsource/anton", "anton-latin-400-normal"],
  ["DM-Sans", "@fontsource-variable/dm-sans", "dm-sans-latin-wght-normal"],
]) {
  await copyFile(
    "node_modules/" + folder + "/files/" + file + ".woff2",
    dest + "/" + name + ".woff2",
  );
  await copyFile(
    "node_modules/" + folder + "/LICENSE",
    dest + "/" + name + "-LICENSE.txt",
  );
}
const notices = [];
for (const name of [
  "@fontsource/anton",
  "@fontsource-variable/dm-sans",
  "@fontsource/yellowtail",
  "leaflet",
  "react",
  "react-dom",
  "lucide-react",
]) {
  const root = "node_modules/" + name + "/";
  const content = await readFile(root + "LICENSE", "utf8").catch(() =>
    readFile(root + "LICENSE.txt", "utf8"),
  );
  notices.push(name + "\n\n" + content);
}
await writeFile("public/THIRD-PARTY-NOTICES.txt", notices.join("\n\n"));
