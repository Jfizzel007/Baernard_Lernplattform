/**
 * Build the freestanding mascot PNGs that ship in /public/mascot/.
 *
 * Source artwork (`Lernplatform_bilder/`) is gitignored and lives only
 * on the user's disk. Each source image has a near-uniform light-grey
 * backdrop; the bear's white body is enclosed by a clean black outline,
 * so a corner-seeded flood fill strips only the surrounding grey while
 * leaving the bear interior untouched.
 *
 * Run with: node scripts/strip-bear-bg.mjs
 * Re-running is safe — outputs are deterministic.
 */

import sharp from "sharp";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const SRC_DIR = path.join(ROOT, "Lernplatform_bilder");
const DST_DIR = path.join(ROOT, "public", "mascot");

// Source filenames are matched by a unique ASCII substring rather than
// the exact name — Windows normalizes ü/ä/ö in path strings (NFC vs NFD)
// inconsistently, so umlaut-free substrings avoid the encoding rabbit
// hole. Each `match` must be unique among all files in SRC_DIR.
const INPUTS = [
  { match: "jo (1)", dst: "bear-logo.png" },
  { match: "jo (2)", dst: "bear-thumbs-up.png" },
  { match: "Grin", dst: "bear-happy.png" },
  { match: "lachend, herzlich", dst: "bear-laughing.png" },
  { match: "aufgeregt begeistert", dst: "bear-excited.png" },
  { match: "Comic", dst: "bear-surprised.png" },
  { match: "cool selbstbewusst", dst: "bear-cool.png" },
  { match: "gelangweilt", dst: "bear-bored.png" },
  { match: "traurig", dst: "bear-sad.png" },
  { match: "verwirrt", dst: "bear-confused.png" },
  { match: "erschrocken", dst: "bear-worried.png" },
  { match: "grimmiger", dst: "bear-angry.png" },
];

// Resolve each INPUTS entry to a concrete source filename by scanning
// the source directory. Returns `{srcFile, dst}` pairs ready for
// stripOne(). Throws if a match is missing or ambiguous.
async function resolveInputs() {
  const dirEntries = await fs.readdir(SRC_DIR);
  const resolved = [];
  for (const { match, dst } of INPUTS) {
    const needle = match.toLowerCase();
    const hits = dirEntries.filter((f) => f.toLowerCase().includes(needle));
    if (hits.length === 0) throw new Error(`No source file matches "${match}"`);
    if (hits.length > 1)
      throw new Error(`Ambiguous match for "${match}": ${hits.join(", ")}`);
    resolved.push({ srcFile: hits[0], dst });
  }
  return resolved;
}

// Tolerance for "is this pixel the backdrop color". Bear's white interior
// is ~(255,255,255); backdrop is ~(210,210,210). 35 keeps them separated.
const TOL = 35;

async function stripOne(srcFile, dstFile) {
  const srcPath = path.join(SRC_DIR, srcFile);
  const dstPath = path.join(DST_DIR, dstFile);

  // Read the file via Node's fs first, then hand the Buffer to sharp.
  // Windows + sharp disagree on Unicode path normalization for filenames
  // containing umlauts; routing through Buffer sidesteps the issue.
  const srcBuf = await fs.readFile(srcPath);
  const raw = await sharp(srcBuf).ensureAlpha().raw().toBuffer({
    resolveWithObject: true,
  });
  const { data, info } = raw;
  const { width, height, channels } = info;

  // Pick the backdrop colour from the top-left corner — it's grey there
  // on every source image.
  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];

  const visited = new Uint8Array(width * height);
  const stack = [];

  // Seed every border pixel so flood fill reaches the whole exterior.
  for (let x = 0; x < width; x++) {
    stack.push(x);
    stack.push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    stack.push(y * width);
    stack.push(y * width + width - 1);
  }

  function matchesBg(idx) {
    const o = idx * channels;
    return (
      Math.abs(data[o] - bgR) <= TOL &&
      Math.abs(data[o + 1] - bgG) <= TOL &&
      Math.abs(data[o + 2] - bgB) <= TOL
    );
  }

  while (stack.length) {
    const idx = stack.pop();
    if (visited[idx]) continue;
    if (!matchesBg(idx)) continue;
    visited[idx] = 1;

    const y = Math.floor(idx / width);
    const x = idx - y * width;

    if (x > 0) stack.push(idx - 1);
    if (x < width - 1) stack.push(idx + 1);
    if (y > 0) stack.push(idx - width);
    if (y < height - 1) stack.push(idx + width);
  }

  for (let i = 0; i < visited.length; i++) {
    if (visited[i]) data[i * channels + 3] = 0;
  }

  await sharp(data, { raw: { width, height, channels } })
    .png({ compressionLevel: 9 })
    .toFile(dstPath);

  const cleared = visited.reduce((acc, v) => acc + v, 0);
  const pct = ((cleared / (width * height)) * 100).toFixed(1);
  console.log(`${srcFile.slice(0, 60).padEnd(62)} → ${dstFile.padEnd(24)} ${pct}% transparent`);
}

const resolved = await resolveInputs();
for (const { srcFile, dst } of resolved) {
  await stripOne(srcFile, dst);
}
