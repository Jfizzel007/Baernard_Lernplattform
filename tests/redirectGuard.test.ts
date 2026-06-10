import { describe, it, expect } from "vitest";
import { safeNext } from "@/lib/auth/redirectGuard";

describe("safeNext — open-redirect guard", () => {
  it("allows same-origin absolute paths", () => {
    expect(safeNext("/")).toBe("/");
    expect(safeNext("/vocabulary")).toBe("/vocabulary");
    expect(safeNext("/lessons/cloze?level=B1")).toBe("/lessons/cloze?level=B1");
    expect(safeNext("/path#hash")).toBe("/path#hash");
  });

  it("rejects protocol-relative URLs (//evil.com)", () => {
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("//evil.com/baernard-clone")).toBe("/");
  });

  it("rejects backslash tricks the browser normalises to //", () => {
    expect(safeNext("/\\evil.com")).toBe("/");
  });

  it("rejects absolute URLs with a scheme", () => {
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("http://evil.com")).toBe("/");
    expect(safeNext("javascript:alert(1)")).toBe("/");
  });

  it("rejects relative paths that don't start with a single slash", () => {
    expect(safeNext("evil.com")).toBe("/");
    expect(safeNext("../etc/passwd")).toBe("/");
  });

  it("falls back to / for empty / null / undefined", () => {
    expect(safeNext("")).toBe("/");
    expect(safeNext(null)).toBe("/");
    expect(safeNext(undefined)).toBe("/");
  });
});
