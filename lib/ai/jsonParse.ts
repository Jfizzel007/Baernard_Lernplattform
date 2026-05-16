/**
 * Tolerant JSON parser for LLM outputs.
 *
 * LLMs occasionally produce *almost* valid JSON — with code fences, smart
 * quotes, trailing commas, prose around it, or unescaped quotes inside string
 * values. Strict JSON.parse rejects all of those. This helper tries a series
 * of progressively forgiving strategies; the first one that succeeds wins.
 *
 * Returns the parsed value, or throws the most informative error if every
 * strategy fails.
 */
export function parseLooseJson<T = unknown>(raw: string): T {
  if (typeof raw !== "string") {
    throw new TypeError(`parseLooseJson: expected string, got ${typeof raw}`);
  }

  const cleaners: Array<(s: string) => string> = [
    // 1. Identity (most outputs are already valid).
    (s) => s,
    // 2. Strip leading/trailing markdown code fences.
    stripFences,
    // 3. Slice from the first '{' / '[' to the matching last '}' / ']' to drop prose.
    sliceToOuterBrackets,
    // 4. Normalise smart quotes to ASCII.
    normaliseSmartQuotes,
    // 5. Combo: fences → outer brackets → smart quotes → trailing commas.
    (s) => stripTrailingCommas(normaliseSmartQuotes(sliceToOuterBrackets(stripFences(s)))),
    // 6. Heaviest pass — also escape unescaped double-quotes inside string values.
    (s) =>
      escapeInnerQuotes(
        stripTrailingCommas(normaliseSmartQuotes(sliceToOuterBrackets(stripFences(s))))
      ),
  ];

  let lastError: unknown = null;
  for (const clean of cleaners) {
    try {
      return JSON.parse(clean(raw)) as T;
    } catch (e) {
      lastError = e;
    }
  }
  if (lastError instanceof Error) throw lastError;
  throw new Error("Could not parse LLM output as JSON");
}

function stripFences(s: string): string {
  return s
    .replace(/^\s*```(?:json|JSON)?\s*\r?\n?/m, "")
    .replace(/\r?\n?\s*```\s*$/m, "")
    .trim();
}

function sliceToOuterBrackets(s: string): string {
  const trimmed = s.trim();
  // Find the start of the outer JSON value.
  const firstBrace = trimmed.indexOf("{");
  const firstBracket = trimmed.indexOf("[");
  const start =
    firstBrace === -1
      ? firstBracket
      : firstBracket === -1
        ? firstBrace
        : Math.min(firstBrace, firstBracket);
  if (start === -1) return trimmed;
  // Find matching close: take the LAST closing brace/bracket of the same kind
  // that the start opens. This is a heuristic — it works for outputs that
  // wrap a single root JSON value with prose around it, which is the usual case.
  const opener = trimmed[start];
  const closer = opener === "{" ? "}" : "]";
  const end = trimmed.lastIndexOf(closer);
  if (end === -1 || end <= start) return trimmed.slice(start);
  return trimmed.slice(start, end + 1);
}

function normaliseSmartQuotes(s: string): string {
  return s
    .replace(/[‘’‚‛]/g, "'") // single smart quotes
    .replace(/[“”„‟]/g, '"'); // double smart quotes
}

function stripTrailingCommas(s: string): string {
  // Remove ",  " before "}" or "]", respecting strings is hard to do without a
  // real tokenizer. The naive replace below is good enough for LLM output
  // because the trailing-comma pattern only appears in structural positions
  // that JSON.parse rejects.
  return s.replace(/,(\s*[}\]])/g, "$1");
}

/**
 * Escape unescaped double-quotes that appear *inside* string values.
 * This walks the string character-by-character with a simple state machine
 * tracking whether we're inside a string literal. It's intentionally
 * conservative: only quote-after-letter / quote-after-space transitions
 * INSIDE a string get escaped — terminating quotes are detected by what
 * follows them (`,`, `}`, `]`, `:`, whitespace, end of input).
 */
function escapeInnerQuotes(s: string): string {
  let out = "";
  let i = 0;
  let inString = false;
  while (i < s.length) {
    const ch = s[i];
    if (!inString) {
      out += ch;
      if (ch === '"') inString = true;
      i++;
      continue;
    }
    // We are inside a string.
    if (ch === "\\") {
      // Pass through the escape sequence as-is.
      out += ch + (s[i + 1] ?? "");
      i += 2;
      continue;
    }
    if (ch === '"') {
      // Look ahead: is this a real terminator?
      let j = i + 1;
      while (j < s.length && s[j] === " ") j++;
      const next = s[j] ?? "";
      const isTerminator = next === "" || ",}]:".includes(next) || next === "\n" || next === "\r";
      if (isTerminator) {
        out += '"';
        inString = false;
        i++;
      } else {
        // Inner quote — escape it.
        out += '\\"';
        i++;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}
