import { describe, it, expect } from "vitest";
import { inferStandardFamily } from "@/lib/rag/standard-family";

describe("inferStandardFamily", () => {
  it("returns ASTM when only ASTM is mentioned", () => {
    expect(inferStandardFamily("AGA", "Diatur di ASTM A123.")).toBe("ASTM");
  });

  it("returns ISO/ASNZS when only an ISO/AS-NZS marker is mentioned", () => {
    expect(inferStandardFamily("GAA", "Mengacu ke ISO 1461 Table 3.")).toBe("ISO/ASNZS");
  });

  it("returns general when both families are mentioned", () => {
    expect(inferStandardFamily("AGA", "Perbandingan ASTM A123 dan ISO 1461.")).toBe("general");
  });

  it("falls back to source when neither family is mentioned", () => {
    expect(inferStandardFamily("AGA", "Zinc melindungi baja secara galvanik.")).toBe("ASTM");
    expect(inferStandardFamily("GAA", "Zinc melindungi baja secara galvanik.")).toBe("ISO/ASNZS");
  });

  it("matches AS/NZS as an ISO-family marker", () => {
    expect(inferStandardFamily("GAA", "Lihat AS/NZS 4680 untuk rentangnya.")).toBe("ISO/ASNZS");
  });
});
