import { mmToIn, inToMm } from "./tools/units";

// "inch"/"inci" dicek lebih dulu supaya alternation tidak berhenti di "in"
// dan menyisakan "ch"/"ci" tak terkonsumsi di tengah kata. Case-insensitive
// (flag "i") supaya "MM"/"IN" di awal kalimat atau hasil copy-paste tabel
// tetap kena konversi.
//
// Dedup guard TIDAK dilipat jadi lookbehind/lookahead di pattern ini: kalau
// lookbehind menolak match "0.39" (didahului "≈"), regex akan mundur dan
// malah cocok ke "39 in" (potongan digit yang tidak didahului "≈") --
// menghasilkan konversi yang salah dari sub-string angka. Makanya guard-nya
// tetap manual di callback, dicek terhadap match penuh, bukan di pattern.
const UNIT_PATTERN = /(\d+(?:[.,]\d+)?)\s?(inch|inci|mm|in)\b/gi;

function formatConverted(value: number, decimals: number): string {
  const fixed = value.toFixed(decimals);
  return fixed.includes(".") ? fixed.replace(/0+$/, "").replace(/\.$/, "") : fixed;
}

/**
 * Menyisipkan nilai padanan mm<->in di sebelah tiap ukuran yang muncul di
 * jawaban chat, supaya user tidak perlu menghitung sendiri saat model
 * menjawab pakai satu satuan. Konversi dihitung di sini secara deterministik
 * (bukan oleh LLM) sesuai CLAUDE.md #1 -- model dilarang menghitung konversi
 * satuan sendiri, lihat ATURAN ANGKA di system-prompt.ts.
 */
export function autoConvertUnits(text: string): string {
  return text.replace(
    UNIT_PATTERN,
    (match: string, rawNum: string, rawUnit: string, offset: number, full: string) => {
      const after = full.slice(offset + match.length, offset + match.length + 3);
      if (/^\s?\(≈/.test(after)) return match;
      const before = full.slice(Math.max(0, offset - 1), offset);
      if (before === "≈") return match;

      const unit = rawUnit.toLowerCase();
      if (unit === "in") {
        // "in" telanjang (bukan "inch"/"inci") gampang salah-match di luar
        // konteks satuan: kata majemuk berhubung strip ("2 in-line
        // inspection") atau idiom rasio ("1 in 500 kasus"). Keduanya
        // ditolak di sini supaya tidak menyisipkan konversi yang mengarang
        // angka di prosa yang tidak sedang membicarakan ukuran.
        const tail = full.slice(offset + match.length);
        if (/^(?:-[a-z]|\s+\d)/i.test(tail)) return match;
      }

      const value = parseFloat(rawNum.replace(",", "."));
      if (Number.isNaN(value)) return match;

      if (unit === "mm") {
        return `${match} (≈${formatConverted(mmToIn(value), 2)} in)`;
      }
      return `${match} (≈${formatConverted(inToMm(value), 1)} mm)`;
    },
  );
}
