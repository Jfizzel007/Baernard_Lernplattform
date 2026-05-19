/**
 * Strip the flat grey backdrop from the mascot images by flood-filling
 * from the four corners. The bear's white interior is enclosed by black
 * outlines, so flood-fill from outside leaves it intact.
 *
 * One-shot tool — run with: node scripts/strip-bear-bg.mjs
 */

import sharp from "sharp";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_MASCOT = path.join(__dirname, "..", "public", "mascot");

// Two inputs → two outputs. Each input has a near-uniform light-grey
// background that we want to turn transparent.
const INPUTS = [
  { src: "bear-logo.png", dst: "bear-logo.png" },
  { src: "bear-thumbs-up.jpg", dst: "bear-thumbs-up.png" },
];

// Tolerance for "is this the background color". Bear's white interior is
// ~(255,255,255); backdrop is ~(210,210,210). A radius of 35 keeps them
// well separated.
const TOL = 35;

async function stripOne(srcRel, dstRel) {
  const srcPath = path.join(PUBLIC_MASCOT, srcRel);
  const dstPath = path.join(PUBLIC_MASCOT, dstRel);

  const raw = await sharp(srcPath).ensureAlpha().raw().toBuffer({
    resolveWithObject: true,
  });
  const { data, info } = raw;
  const { width, height, channels } = info;

  // Pick the background color from the top-left corner (it's grey there
  // in both source images). 4 channels because of ensureAlpha().
  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];

  const visited = new Uint8Array(width * height);
  const stack = [];

  // Seed from every pixel along the four borders.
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
    const dr = data[o] - bgR;
    const dg = data[o + 1] - bgG;
    const db = data[o + 2] - bgB;
    return Math.abs(dr) <= TOL && Math.abs(dg) <= TOL && Math.abs(db) <= TOL;
  }

  // Iterative flood-fill (stack is huge for big images, but Node handles
  // millions of entries without trouble).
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

  // Apply transparency to every visited pixel.
  for (let i = 0; i < visited.length; i++) {
    if (visited[i]) {
      data[i * channels + 3] = 0;
    }
  }

  await sharp(data, { raw: { width, height, channels } })
    .png({ compressionLevel: 9 })
    .toFile(dstPath);

  const cleared = visited.reduce((acc, v) => acc + v, 0);
  console.log(
    `${srcRel} → ${dstRel}  (${cleared.toLocaleString()} px transparent, ` +
      `${((cleared / (width * height)) * 100).toFixed(1)}% of image)`
  );
}

for (const { src, dst } of INPUTS) {
  // If destination differs from source, remove the source after writing the
  // PNG version so we don't ship both formats.
  await stripOne(src, dst);
  if (src !== dst) {
    await fs.unlink(path.join(PUBLIC_MASCOT, src));
    console.log(`  deleted original ${src}`);
  }
}
