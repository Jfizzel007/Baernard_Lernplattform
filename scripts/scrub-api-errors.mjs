/**
 * One-shot security transform: stop API route catch-blocks from echoing
 * `err.message` back to the client (it can leak AI-SDK key fragments and
 * Prisma schema detail). Replaces the common pattern
 *
 *   return Response.json(
 *     { error: err instanceof Error ? err.message : "FALLBACK" },
 *     { status: NNN }
 *   );
 *
 * with
 *
 *   return apiError("tag", err, "FALLBACK", NNN);
 *
 * and ensures the `apiError` import is present. Logs each file it changes
 * so the diff can be reviewed. Idempotent.
 *
 * Run: node scripts/scrub-api-errors.mjs
 */

import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_DIR = path.join(__dirname, "..", "app", "api");

// Matches the multi-line Response.json catch return. Captures the fallback
// string and the status code. [\s\S] so it spans newlines.
const RETURN_RE =
  /return Response\.json\(\s*\{\s*error:\s*err instanceof Error \? err\.message : "([^"]+)"\s*,?\s*\}\s*,\s*\{\s*status:\s*(\d+)\s*\}\s*\);/g;

function tagFromPath(file) {
  // app/api/exercises/cloze/route.ts → "exercises/cloze"
  const rel = path.relative(API_DIR, file).replace(/\\/g, "/");
  return rel.replace(/\/route\.ts$/, "");
}

async function walk(dir) {
  const ents = await fs.readdir(dir, { withFileTypes: true });
  const out = [];
  for (const e of ents) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else if (e.name === "route.ts") out.push(full);
  }
  return out;
}

function ensureImport(src) {
  if (src.includes('from "@/lib/api/errors"')) return src;
  // Insert after the last top-of-file import statement.
  const lines = src.split("\n");
  let lastImport = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^import .* from ".*";/.test(lines[i])) lastImport = i;
    // Stop scanning once we hit the first non-import, non-blank line after
    // imports have started — avoids matching dynamic imports deeper down.
    if (lastImport >= 0 && lines[i].trim() && !/^import /.test(lines[i])) break;
  }
  if (lastImport === -1) return src; // no imports? leave alone
  lines.splice(lastImport + 1, 0, 'import { apiError } from "@/lib/api/errors";');
  return lines.join("\n");
}

async function main() {
  const files = await walk(API_DIR);
  let changed = 0;
  for (const file of files) {
    const original = await fs.readFile(file, "utf8");
    const tag = tagFromPath(file);
    let count = 0;
    let updated = original.replace(RETURN_RE, (_m, fallback, status) => {
      count++;
      return `return apiError("${tag}", err, "${fallback}", ${status});`;
    });
    if (count === 0) continue;
    updated = ensureImport(updated);
    await fs.writeFile(file, updated);
    changed++;
    console.log(`  ${tag}: ${count} catch-block(s) scrubbed`);
  }
  console.log(`\n✔ done. ${changed} file(s) changed.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
