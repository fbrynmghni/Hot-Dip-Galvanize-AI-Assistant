/**
 * Port TS dari `workers/ingest/src/galva_ingest/metadata.py::infer_standard_family`.
 * Dipakai oleh indexer yang berjalan di sisi TS (mis. scripts/index-hub-content.ts)
 * yang tidak melalui pipeline Python. Daftar token ISO diturunkan dari
 * EXACT_TOKENS di ./query-expansion.ts supaya tidak ada dua daftar manual di
 * sisi TS; yang masih harus disinkronkan manual cuma versi Python-nya
 * (lintas bahasa, tidak bisa di-import langsung).
 */

import { EXACT_TOKENS } from "./query-expansion";

export type StandardFamily = "ASTM" | "ISO/ASNZS" | "general";

// "AS/NZS" bare (tanpa nomor) tetap ditulis eksplisit sebagai safety net --
// EXACT_TOKENS hanya punya nomor AS/NZS yang sudah dikenal (4680/4792/2312.2),
// jadi nomor AS/NZS baru yang belum ditambahkan ke EXACT_TOKENS masih tertangkap.
const ISO_MARKERS = ["AS/NZS", ...EXACT_TOKENS.filter((t) => t.startsWith("ISO"))];

/**
 * Tebakan berdasarkan teks; fallback ke `source` hanya bila teks tidak
 * menyebut standar mana pun. Teks yang menyebut KEDUA keluarga (mis.
 * perbandingan ASTM vs ISO) ditandai "general" -- jangan sampai dipakai
 * sebagai sumber angka untuk satu standar saja.
 */
export function inferStandardFamily(source: "AGA" | "GAA", text: string): StandardFamily {
  const t = text.toUpperCase();
  const mentionsAstm = t.includes("ASTM");
  const mentionsIso = ISO_MARKERS.some((marker) => t.includes(marker));
  if (mentionsAstm && mentionsIso) return "general";
  if (mentionsAstm) return "ASTM";
  if (mentionsIso) return "ISO/ASNZS";
  return source === "AGA" ? "ASTM" : "ISO/ASNZS";
}
