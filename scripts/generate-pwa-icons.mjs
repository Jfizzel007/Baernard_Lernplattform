/**
 * Generate PWA icons from the bear-logo mascot.
 *
 * Outputs:
 *   public/icons/icon-192.png       (PWA / Android homescreen)
 *   public/icons/icon-512.png       (PWA / Android splash)
 *   public/icons/icon-maskable.png  (maskable: 512×512 with 20% safe-zone padding)
 *   public/icons/apple-touch-icon.png  (180×180, iOS homescreen)
 *   public/favicon.ico              (browser tab; multi-size ICO)
 *
 * Maskable variant follows the W3C spec: the device's launcher might
 * clip the icon to a circle, squircle, or rounded rect — we pad the
 * artwork so it survives any of those crops.
 *
 * Run with: node scripts/generate-pwa-icons.mjs
 * Idempotent — re-runs overwrite the outputs deterministically.
 */

import sharp from "sharp";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "public", "mascot", "bear-logo.png");
const OUT = path.join(ROOT, "public", "icons");

// Background colour for the icon plate. The bear PNG has a transparent
// background after the strip-bear-bg pipeline; on dark phone homescreens
// the transparent bear would float — we plate it on the brand cream so it
// reads as a solid app icon.
const PLATE = { r: 250, g: 244, b: 230, alpha: 1 };

async function plateIcon(size, paddingPct = 0) {
  const inner = Math.round(size * (1 - paddingPct));
  const offset = Math.round((size - inner) / 2);
  // Resize bear to fit the inner box, contain so it doesn't crop.
  const bearBuf = await sharp(SRC)
    .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: PLATE,
    },
  })
    .composite([{ input: bearBuf, top: offset, left: offset }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });

  // PWA 192 and 512 — standard sizes Android/Chromium expect.
  await fs.writeFile(path.join(OUT, "icon-192.png"), await plateIcon(192, 0.1));
  console.log("✓ icon-192.png");
  await fs.writeFile(path.join(OUT, "icon-512.png"), await plateIcon(512, 0.1));
  console.log("✓ icon-512.png");

  // Maskable: 20% safe-zone padding per W3C maskable-app-icon spec.
  await fs.writeFile(path.join(OUT, "icon-maskable.png"), await plateIcon(512, 0.2));
  console.log("✓ icon-maskable.png");

  // Apple touch icon — 180×180, no transparency, no rounded corners
  // (iOS adds those). Same plate approach.
  await fs.writeFile(
    path.join(OUT, "apple-touch-icon.png"),
    await plateIcon(180, 0.1)
  );
  console.log("✓ apple-touch-icon.png");

  // Favicon — 32×32 PNG (modern browsers accept PNG via favicon link).
  await fs.writeFile(path.join(OUT, "favicon-32.png"), await plateIcon(32, 0.05));
  console.log("✓ favicon-32.png");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
