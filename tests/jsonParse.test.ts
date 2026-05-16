import { describe, it, expect } from "vitest";
import { parseLooseJson } from "@/lib/ai/jsonParse";

describe("parseLooseJson", () => {
  it("parses plain JSON", () => {
    expect(parseLooseJson('{"a":1,"b":"x"}')).toEqual({ a: 1, b: "x" });
  });

  it("strips ```json fences", () => {
    const raw = '```json\n{"score": 0.8}\n```';
    expect(parseLooseJson(raw)).toEqual({ score: 0.8 });
  });

  it("ignores prose before/after the JSON", () => {
    const raw = `Here is the result:\n\n{"x":1}\n\nHope that helps!`;
    expect(parseLooseJson(raw)).toEqual({ x: 1 });
  });

  it("normalises smart double-quotes", () => {
    // Claude sometimes emits typographic double-quotes for keys/values.
    const raw = `{“ok”:true,“msg”:“yes”}`;
    const result = parseLooseJson<{ ok: boolean; msg: string }>(raw);
    expect(result.ok).toBe(true);
    expect(result.msg).toBe("yes");
  });

  it("tolerates trailing commas", () => {
    const raw = `{"a":1,"b":[1,2,3,],}`;
    expect(parseLooseJson(raw)).toEqual({ a: 1, b: [1, 2, 3] });
  });

  it("escapes unescaped inner quotes inside strings", () => {
    // Claude sometimes emits: "feedback": "She said "hi" to me."
    const raw = `{"feedback": "She said "hi" to me."}`;
    expect(parseLooseJson<{ feedback: string }>(raw).feedback).toBe(
      'She said "hi" to me.'
    );
  });

  it("throws on hopelessly broken input", () => {
    expect(() => parseLooseJson("totally not json")).toThrow();
  });

  it("parses arrays at top level", () => {
    expect(parseLooseJson("[1, 2, 3]")).toEqual([1, 2, 3]);
  });
});
