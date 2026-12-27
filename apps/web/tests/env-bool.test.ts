import { describe, expect, it } from "vitest";
import { readBoolEnv } from "@/lib/env";

describe("readBoolEnv", () => {
  it("memakai fallback bila tidak diset atau kosong", () => {
    expect(readBoolEnv("X", true, {})).toBe(true);
    expect(readBoolEnv("X", true, { X: "   " })).toBe(true);
    expect(readBoolEnv("X", false, {})).toBe(false);
  });

  it("mengenali lebih dari satu kata untuk mati", () => {
    // `!== "off"` saja akan membiarkan RAG_VECTOR_SEARCH=false tetap MENYALA,
    // padahal operator yang menulisnya jelas bermaksud mematikan.
    for (const v of ["off", "OFF", " false ", "0", "no"]) {
      expect(readBoolEnv("X", true, { X: v })).toBe(false);
    }
  });

  it("mengenali kosakata menyala", () => {
    for (const v of ["on", "TRUE", "1", "yes"]) {
      expect(readBoolEnv("X", false, { X: v })).toBe(true);
    }
  });

  it("nilai tak dikenal jatuh ke fallback, tidak mematikan fitur diam-diam", () => {
    expect(readBoolEnv("X", true, { X: "mati" })).toBe(true);
    expect(readBoolEnv("X", false, { X: "nyala" })).toBe(false);
  });
});
