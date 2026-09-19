import { describe, it, expect } from "vitest";
import { extractCitedChunks } from "@/lib/rag/hub-extract";

function cite(org: "AGA" | "GAA", href: string, note: string): string {
  return `<a href="${href}" title="${note}" aria-label="Sumber ${org}: ${note}">${org}</a>`;
}

describe("extractCitedChunks", () => {
  it("extracts one chunk from a section with a single citation", () => {
    const html = `<section><h2>Judul</h2><div><p>Klaim teknis ${cite("AGA", "https://galvanizeit.org/a", "Artikel A")}.</p></div></section>`;
    const chunks = extractCitedChunks(html);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toMatchObject({
      source: "AGA",
      url: "https://galvanizeit.org/a",
      title: "Artikel A",
      section: "Judul",
    });
    expect(chunks[0].text).toContain("Klaim teknis");
    expect(chunks[0].text).not.toContain("AGA");
  });

  it("skips a section with no citation at all (does not fabricate attribution)", () => {
    const html = `<section><h2>Tanpa sitasi</h2><div><p>Komentar editorial tanpa sumber.</p></div></section>`;
    expect(extractCitedChunks(html)).toHaveLength(0);
  });

  it("emits one chunk per distinct citation when a section cites both AGA and GAA", () => {
    const html = `<section><h2>Campuran</h2><div><p>Paragraf ${cite("AGA", "https://galvanizeit.org/a", "A")} dan ${cite("GAA", "https://gaa.com.au/b", "B")}.</p></div></section>`;
    const chunks = extractCitedChunks(html);
    expect(chunks).toHaveLength(2);
    expect(chunks.map((c) => c.source).sort()).toEqual(["AGA", "GAA"]);
    expect(chunks[0].text).toBe(chunks[1].text);
  });

  it("dedupes repeated citations to the same URL within one section", () => {
    const html = `<section><h2>Ulang</h2><div><p>${cite("AGA", "https://galvanizeit.org/a", "A")} lalu ${cite("AGA", "https://galvanizeit.org/a", "A")} lagi.</p></div></section>`;
    expect(extractCitedChunks(html)).toHaveLength(1);
  });

  it("uses the stamp-label as section heading for SafetyNote/Misconception-style divs", () => {
    const html = `<div><p class="stamp-label">⚠ Keselamatan</p>Rongga tertutup berisiko meledak ${cite("AGA", "https://galvanizeit.org/vent", "Vent")}.</div>`;
    const chunks = extractCitedChunks(html);
    expect(chunks).toHaveLength(1);
    expect(chunks[0].section).toBe("Keselamatan");
  });
});
