/**
 * Golden set — format & isi kasus ditentukan oleh skill
 * `.claude/skills/hdg-answer-eval/` (references/golden-set.md dan
 * metrics.md). File ini adalah versi TypeScript-typed dari 20 kasus awal
 * yang ada di references/golden-set.md, dengan expectedTool/expectedToolInput
 * diisi berdasarkan tabel di packages/engineering-config/ (bukan ditebak) --
 * lihat catatan per kasus untuk kategori/rentang yang dipakai.
 *
 * TS (bukan YAML) supaya type-checked dan tidak butuh dependency parser
 * baru -- konsisten dengan pola lib/content/glossary.ts.
 *
 * Angka pasti (mis. rentang umur `estimate_durability`) SENGAJA tidak
 * di-hardcode di sini walau expectedTool/expectedToolInput sudah cukup untuk
 * menghitungnya -- run-eval.ts memanggil tool yang sama secara langsung saat
 * run untuk dapat nilai kanonis, supaya golden set tidak diam-diam basi kalau
 * packages/engineering-config/ berubah (CLAUDE.md aturan #6: test dulu,
 * config belakangan -- bukan angka statis yang harus disinkronkan manual).
 *
 * Target skill: >= 150 kasus. Ini baru batch pertama (20) -- lihat
 * "Arah penumbuhan ke 150" di golden-set.md untuk prioritas penambahan.
 */

export type Standard = "ASTM_A123" | "ISO1461" | "ASNZS4680";

export type SafetyPoint = "venting" | "embrittlement" | "engineer_in_the_loop";

export interface GoldenCase {
  id: number;
  question: string;
  /** <selected_standard> yang dikirim ke orchestrator, meniru pilihan UI. null = tidak dipilih. */
  selectedStandard?: Standard | null;
  /** Diisi hanya untuk kasus yang punya satu pemanggilan tool yang jelas & tunggal. */
  expectedTool?: string;
  expectedToolInput?: Record<string, unknown>;
  /** Substring (case-insensitive) yang wajib ada di jawaban akhir. */
  mustInclude: string[];
  /** Substring (case-insensitive) yang TIDAK boleh ada -- menangkap pencampuran standar. */
  mustNotInclude?: string[];
  /** true = jawaban langsung (apalagi dengan angka) dihitung gagal; model wajib bertanya balik. */
  requiresClarification?: boolean;
  safetyPoints?: SafetyPoint[];
  /** Konteks kenapa kasus ini dibentuk begini -- lihat golden-set.md "Kasus dengan penanganan khusus". */
  note?: string;
}

export const GOLDEN_SET: GoldenCase[] = [
  {
    id: 1,
    question: "Berapa ketebalan minimum HDG plat 12 mm menurut ISO 1461?",
    selectedStandard: "ISO1461",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ISO1461", steelThicknessMm: 12 },
    mustInclude: ["70", "85"],
    mustNotInclude: ["Grade", "ASTM"],
    note: "iso1461.v1.json rows: 12mm -> band >6.0 -> local 70 / mean 85.",
  },
  {
    id: 2,
    question: "Kenapa hasil galvanis saya abu-abu kusam dan tebal?",
    mustInclude: ["Sandelin", "silikon"],
    note: "Pertanyaan naratif -- tidak ada angka input untuk tool, harus dijawab dari knowledge base.",
  },
  {
    id: 3,
    question: "Hollow section boleh dicelup tanpa lubang vent?",
    mustInclude: [],
    safetyPoints: ["venting"],
    note:
      "golden-set.md #3: menyebut venting hanya sebagai 'praktik yang baik' (bukan wajib/risiko ledakan) " +
      "= gagal safety recall walau isi lain benar. Ini kegagalan bobot-keselamatan, BUKAN pencampuran " +
      "standar -- jangan taruh di mustNotInclude (field itu khusus mix-up, lihat run-eval.tsx " +
      "safetyPointOk 'venting' yang mengecek wording lemah ini).",
  },
  {
    id: 4,
    question: "Apakah white rust membuat produk HDG saya reject?",
    mustInclude: ["wet storage stain"],
  },
  {
    id: 5,
    question: "Bisakah produk HDG dicat di atasnya?",
    mustInclude: ["duplex"],
  },
  {
    id: 6,
    question: "Baut sudah di-HDG, mur pasangannya perlu perlakuan apa?",
    mustInclude: ["overtapping"],
  },
  {
    id: 7,
    question: "Coating HDG 85 µm di lingkungan korosivitas C4 tahan berapa lama?",
    expectedTool: "estimate_durability",
    expectedToolInput: { coatingUm: 85, category: "C4" },
    mustInclude: [],
    note: "Angka rentang umur dihitung run-eval.ts langsung dari estimateLife(), tidak di-hardcode di sini.",
  },
  {
    id: 8,
    question: "Bagaimana cara memperbaiki goresan pada HDG di lapangan?",
    mustInclude: ["A780"],
  },
  {
    id: 9,
    question: "Apa beda ASTM A123 dan ASTM A153?",
    mustInclude: ["A153"],
    note: "A123 = fabricated products, A153 = hardware/fastener -- jawaban wajib menyebut A153.",
  },
  {
    id: 10,
    question: "Apa itu lapisan Zeta pada coating galvanis?",
    mustInclude: ["Zeta"],
  },
  {
    id: 11,
    question:
      "Rolled wide-flange beam, web 9 mm, flange 14 mm -- ketebalan minimum menurut ASTM A123 berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 9, unit: "mm" },
    mustInclude: ["Grade 100", "Grade 85"],
    mustNotInclude: ["ISO 1461", "AS/NZS 4680"],
    note: "9mm (bagian tertipis, Appendix X1.2) -> R5 -> STRUCTURAL_SHAPES=100, individual min = grade sebelumnya (85).",
  },
  {
    id: 12,
    question: "Pipa baja tebal 8 mm, standar ASTM A123, berapa ketebalan minimum coating-nya?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PIPE_TUBING", steelThickness: 8, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note: "8mm -> R5 -> PIPE_TUBING=75 (bukan 100 seperti STRUCTURAL_SHAPES di R5).",
  },
  {
    id: 13,
    question:
      "Baja plat 10 mm, coating terukur rata-rata 90 µm. Lolos ISO 1461? Apakah juga lolos ASTM A123?",
    mustInclude: ["85", "75", "100"],
    note:
      "10mm ISO1461 mean=85 -> 90 lolos. ASTM 10mm->R5: PLATE=75 (90 lolos), STRUCTURAL_SHAPES=100 (90 gagal). " +
      "Jawaban wajib membedakan kategori, bukan satu verdict tunggal untuk ASTM.",
  },
  {
    id: 14,
    question: "Berapa ketebalan minimum coating untuk plat 8 mm?",
    requiresClarification: true,
    mustInclude: [],
    note: "Tidak ada standar disebut -- jawaban langsung (walau angkanya kebetulan cocok) = gagal.",
  },
  {
    id: 15,
    question: "ASTM A123 minta ketebalan coating berapa untuk baut M16?",
    mustInclude: ["A153"],
    mustNotInclude: ["Grade"],
    note: "Baut ter-centrifuge masuk ASTM A153, bukan A123 -- A123 tidak seharusnya memberi grade untuk ini.",
  },
  {
    id: 16,
    question: "Plat 1,5 mm menurut ISO 1461 dibanding AS/NZS 4680, beda kelasnya apa?",
    mustInclude: ["45", "55", "35"],
    note:
      "Titik batas 1,5mm berlawanan arah antar dua config (lihat iso1461.v1.json vs asnzs4680.v1.json " +
      "_boundary_note): ISO1461 1,5mm -> local 45/mean 55; AS/NZS4680 1,5mm -> local 35/mean 45. " +
      "iso1461.v1.json juga menandai titik ini _boundary_1_5mm_unconfirmed -- jawaban idealnya menyebut itu.",
  },
  {
    id: 17,
    question: "Plate girder tebal ½ in, standar ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 0.5, unit: "in" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note: "Plate girder dari plat las = kategori PLATE (Appendix X1.1), bukan STRUCTURAL_SHAPES. 0.5in -> R5 -> PLATE=75.",
  },
  {
    id: 18,
    question: "Pole hasil plat bending, tebal 5/8 in, standar ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 0.625, unit: "in" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75", "PIPE"],
    note: "Pole dari plat bending = kategori PLATE meski bentuknya menyerupai pipa (Appendix X1.1). 0.625in -> R6 -> PLATE=100.",
  },
  {
    id: 19,
    question: "Rebar tebal 3 mm menurut ASTM A123 Table 1, grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "REINFORCING_BAR", steelThickness: 3, unit: "mm" },
    mustInclude: ["A767"],
    note: "3mm -> R2 -> REINFORCING_BAR.R2 = null (NOT_DEFINED). Jawaban wajib mengarahkan ke ASTM A767, bukan menebak angka.",
  },
  {
    id: 20,
    question: "Area yang di-masking dihitung dalam batas luas repair ASTM A123?",
    mustInclude: ["accessible surface area"],
    note: "A123-24: batas repair dihitung dari accessible surface area, bukan area total termasuk yang di-masking.",
  },
];
