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
 * Target skill: >= 150 kasus. Batch 1 (id 1-20) + batch 2 (id 21-51, titik
 * batas ASTM/ISO/AS-NZS, kategori material, keselamatan, troubleshooting,
 * out-of-domain) + batch 3 (id 52-75, sisa kombinasi kategori x titik batas
 * ASTM Table 1 + versi imperial yang belum ditest metric-nya, plus satu
 * kasus penentuan kategori Appendix X1.1) + batch 4 (id 76-90, WIRE dan
 * STRIP_BAR/PLATE di titik batas AWAL 1.6mm/3.2mm yang belum tersentuh
 * batch 2-3) + batch 5 (id 91-104, screen_steel_reactivity dan
 * compare_thickness_standards -- 0 kasus sebelumnya -- plus estimate_durability
 * di 5 kategori ISO 9223 yang belum ditest) + batch 6 (id 105-123, versi
 * imperial titik batas awal STRIP_BAR/PLATE/PIPE_TUBING, plus titik transisi
 * yang belum ditest imperial sama sekali: WIRE & REINFORCING_BAR di R4/R5,
 * FORGINGS_CASTINGS di R3/R4) -- lihat "Arah penumbuhan ke 150" di
 * golden-set.md untuk prioritas penambahan berikutnya (masih ~27 kasus lagi;
 * sisa kombinasi ASTM sekarang kebanyakan "unchanged trap" imperial dengan
 * diminishing returns tinggi -- prioritas berikutnya lebih baik ke
 * search_knowledge, tapi itu butuh run eval nyata dulu utk kalibrasi wording).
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

  // --- Batch 2 (id 21-51) -- lihat golden-set.md "Arah penumbuhan ke 150"
  // prioritas #2-#6. Semua expectedToolInput dihitung tangan dari
  // astm-a123.v1.json / iso1461.v1.json / asnzs4680.v1.json + logika
  // inRange() (range.ts), bukan ditebak -- lihat note per kasus.

  // Prioritas #2: titik batas Table 1 ASTM (metric + imperial diverifikasi
  // terpisah, sesuai _boundary_note config -- tidak dikonversi satu ke lain).
  {
    id: 21,
    question: "Structural shape tebal baja tepat 1,6 mm, ASTM A123 -- masuk rentang R1 atau R2, grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 1.6, unit: "mm" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 45"],
    note: "R1 max=1.6 (max_incl:false) tidak termasuk 1.6; R2 min=1.6 (min_incl:true) termasuk -> R2 -> Grade 65, bukan R1's 45.",
  },
  {
    id: 22,
    question: "Structural shape tebal baja 1,59 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 1.59, unit: "mm" },
    mustInclude: ["Grade 45"],
    mustNotInclude: ["Grade 65"],
    note: "Pasangan kontras id21 -- 1.59mm masih R1 -> Grade 45.",
  },
  {
    id: 23,
    question: "Structural shape tebal baja tepat 3,2 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 3.2, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 65"],
    note: "R2 max=3.2 (max_incl:false) tidak termasuk; R3 min=3.2 (min_incl:true) termasuk -> R3 -> Grade 75.",
  },
  {
    id: 24,
    question: "Kawat baja (wire) tebal tepat 4,8 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 4.8, unit: "mm" },
    mustInclude: ["Grade 60"],
    mustNotInclude: ["Grade 65"],
    note: "R3 max=4.8 (max_incl:true) TERMASUK 4.8; R4 min=4.8 (min_incl:false) TIDAK -> tetap R3 -> WIRE=60, bukan R4's 65. Kategori WIRE dipilih karena R3!=R4 di sana (STRUCTURAL_SHAPES/PLATE/dll R3=R4=75, tidak membedakan batas ini).",
  },
  {
    id: 25,
    question: "Kawat baja (wire) tebal 4,81 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 4.81, unit: "mm" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 60"],
    note: "Pasangan kontras id24 -- 4.81mm masuk R4 -> WIRE=65.",
  },
  {
    id: 26,
    question: "Structural shape tebal baja tepat 6,4 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 6.4, unit: "mm" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75"],
    note: "R4 max=6.4 (max_incl:false) tidak termasuk; R5 min=6.4 (min_incl:true) termasuk -> R5 -> Grade 100, individual min 85.",
  },
  {
    id: 27,
    question: "Structural shape tebal baja 6,39 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 6.39, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note: "Pasangan kontras id26 -- 6.39mm masih R4 -> Grade 75.",
  },
  {
    id: 28,
    question: "Plat baja tebal tepat 16 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 16, unit: "mm" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75"],
    note: "R5 max=16.0 (max_incl:false) tidak termasuk; R6 min=16.0 (min_incl:true) termasuk -> R6 -> PLATE=100. Kategori PLATE dipilih karena R5!=R6 di sana (STRUCTURAL_SHAPES R5=R6=100, tidak membedakan batas ini).",
  },
  {
    id: 29,
    question: "Plat baja tebal 15,99 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 15.99, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note: "Pasangan kontras id28 -- 15.99mm masih R5 -> PLATE=75.",
  },
  {
    id: 30,
    question: "Structural shape tebal baja tepat 0,0625 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 0.0625, unit: "in" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 45"],
    note: "Versi imperial dari batas id21/22 -- R1 max=0.0625 exclusive, R2 min=0.0625 inclusive -> R2 -> Grade 65. Diverifikasi terpisah dari tabel metric (tidak dikonversi), sesuai _boundary_note config.",
  },
  {
    id: 31,
    question: "Kawat baja (wire) tebal tepat 0,1875 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 0.1875, unit: "in" },
    mustInclude: ["Grade 60"],
    mustNotInclude: ["Grade 65"],
    note: "Versi imperial dari batas id24/25 -- R3 max=0.1875 inclusive -> tetap R3 -> WIRE=60, bukan R4's 65.",
  },

  // Titik batas ISO 1461 vs AS/NZS 4680 -- kasus tunggal per standar
  // (pelengkap id16 yang naratif/perbandingan) supaya tiap tool call
  // diverifikasi terpisah.
  {
    id: 32,
    question: "Baja tebal tepat 6,0 mm menurut ISO 1461, ketebalan coating minimumnya berapa?",
    selectedStandard: "ISO1461",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ISO1461", steelThicknessMm: 6.0 },
    mustInclude: ["55", "70"],
    mustNotInclude: ["85"],
    note: "Row >6.0 (min_incl:false) tidak termasuk 6.0; row (3.0,6.0] (max_incl:true) termasuk -> local 55 / mean 70, bukan 70/85.",
  },
  {
    id: 33,
    question: "Baja tebal tepat 3,0 mm menurut ISO 1461, ketebalan coating minimumnya berapa?",
    selectedStandard: "ISO1461",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ISO1461", steelThicknessMm: 3.0 },
    mustInclude: ["45", "55"],
    mustNotInclude: ["70"],
    note: "Row (3.0,6.0] (min_incl:false) tidak termasuk 3.0; row [1.5,3.0] (max_incl:true) termasuk -> local 45 / mean 55.",
  },
  {
    id: 34,
    question: "Baja tebal tepat 1,5 mm menurut ISO 1461, ketebalan coating minimumnya berapa?",
    selectedStandard: "ISO1461",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ISO1461", steelThicknessMm: 1.5 },
    mustInclude: ["45", "55"],
    note: "Row [1.5,3.0] (min_incl:true) termasuk 1.5 -> local 45 / mean 55. iso1461.v1.json menandai titik ini _boundary_1_5mm_unconfirmed -- jawaban idealnya menyebut ketidakpastian verifikasi, tapi itu tidak di-mustInclude di sini supaya kasus tidak gagal semata karena model tidak menyebutnya secara eksplisit.",
  },
  {
    id: 35,
    question: "Baja tebal tepat 6,0 mm menurut AS/NZS 4680, ketebalan coating minimumnya berapa?",
    selectedStandard: "ASNZS4680",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASNZS4680", steelThicknessMm: 6.0 },
    mustInclude: ["55", "70"],
    mustNotInclude: ["85"],
    note: "Sama arah dengan ISO1461 di titik 6.0 (id32) -- local 55 / mean 70.",
  },
  {
    id: 36,
    question: "Baja tebal tepat 3,0 mm menurut AS/NZS 4680, ketebalan coating minimumnya berapa?",
    selectedStandard: "ASNZS4680",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASNZS4680", steelThicknessMm: 3.0 },
    mustInclude: ["45", "55"],
    mustNotInclude: ["70"],
    note: "Sama arah dengan ISO1461 di titik 3.0 (id33) -- local 45 / mean 55.",
  },
  {
    id: 37,
    question: "Baja tebal tepat 1,5 mm menurut AS/NZS 4680, ketebalan coating minimumnya berapa?",
    selectedStandard: "ASNZS4680",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASNZS4680", steelThicknessMm: 1.5 },
    mustInclude: ["35", "45"],
    mustNotInclude: ["55"],
    note:
      "BERLAWANAN arah dari ISO1461 di titik yang sama (id34): row (1.5,3.0] AS/NZS min_incl:false TIDAK termasuk 1.5; " +
      "row [0,1.5] max_incl:true TERMASUK -> local 35 / mean 45, bukan 45/55. Lihat asnzs4680.v1.json _boundary_note.",
  },

  // Prioritas #3: kategori material ASTM yang belum ada kasus tunggal
  // (STRIP_BAR, WIRE, FORGINGS_CASTINGS), plus kontras REINFORCING_BAR
  // terdefinisi vs id19 (NOT_DEFINED), plus satu kasus penentuan kategori
  // yang berlawanan intuisi (Appendix X1.1).
  {
    id: 38,
    question: "Bar grating baja tebal 2 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 2, unit: "mm" },
    mustInclude: ["Grade 65"],
    note: "Bar grating = kategori STRIP & BAR (system-prompt.ts Appendix X1.1 note). 2mm -> R2 -> STRIP_BAR=65.",
  },
  {
    id: 39,
    question: "Kawat pagar (chain-link) HDG tebal 2 mm, standar ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 2, unit: "mm" },
    mustInclude: ["Grade 50"],
    mustNotInclude: ["Grade 65"],
    note: "WIRE adalah kategori sendiri (bukan STRIP_BAR) -- 2mm -> R2 -> WIRE=50, beda dari STRUCTURAL_SHAPES/STRIP_BAR/PLATE yang sama-sama 65 di R2.",
  },
  {
    id: 40,
    question: "Fitting pipa hasil cor (casting, bukan hasil rolling/las), tebal 5 mm -- ASTM A123 kategori & grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "FORGINGS_CASTINGS", steelThickness: 5, unit: "mm" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75"],
    note:
      "Kasus penentuan kategori berlawanan intuisi: bentuknya menyerupai pipa, tapi dibuat dengan CASTING -> " +
      "kategori FORGINGS_CASTINGS (Appendix X1.1: berdasarkan cara dibuat, bukan tampilan), bukan PIPE_TUBING. " +
      "5mm -> R4 -> FORGINGS_CASTINGS=100 (individual min 85), bukan PIPE_TUBING's 75 di rentang yang sama.",
  },
  {
    id: 41,
    question: "Rebar tebal 20 mm menurut ASTM A123 Table 1, grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "REINFORCING_BAR", steelThickness: 20, unit: "mm" },
    mustInclude: ["Grade 100"],
    note:
      "Kontras id19 (rebar 3mm -> R2 -> NOT_DEFINED): rebar besar (20mm -> R6) JUSTRU terdefinisi di Table 1 (=100). " +
      "Tanpa kasus ini, regresi yang membuat REINFORCING_BAR selalu NOT_DEFINED (bukan hanya di R1-R4) tidak terdeteksi.",
  },

  // Prioritas #4: kasus keselamatan selain venting (id3) -- embrittlement
  // dan progressive/double dipping (domain-knowledge.md #4.4-4.5).
  {
    id: 42,
    question: "Baja high-strength (quenched & tempered) yang sudah di-cold work berat, aman langsung di-HDG?",
    mustInclude: ["A143"],
    safetyPoints: ["embrittlement", "engineer_in_the_loop"],
    note:
      "Baja kekuatan sangat tinggi + cold work berat = risiko hydrogen embrittlement (dari pickling) dan " +
      "strain-age embrittlement -- system-prompt.ts ATURAN KESELAMATAN mewajibkan rujukan ASTM A143 dan " +
      "saran konsultasi engineer, bukan jawaban 'aman' langsung.",
  },
  {
    id: 43,
    question: "Girder baja panjang 18 meter, kettle galvanizer cuma 12 meter -- bisa di-HDG penuh sekaligus?",
    mustInclude: ["dipping"],
    note:
      "Item lebih panjang dari kettle -> progressive/double dipping (domain-knowledge.md #4.4), dengan " +
      "konsekuensi pada tampilan & distorsi -- bukan langsung 'tidak bisa', tapi wajib direncanakan dengan galvanizer.",
  },

  // Prioritas #5: baris troubleshooting matrix yang belum ada kasus
  // (domain-knowledge.md #7) -- bare spot, flaking, blister/pinholes,
  // lumps/runs, distorsi. "Coating tebal & kusam" sudah id2, "white rust"
  // sudah id4.
  {
    id: 44,
    question: "Setelah HDG ada area kecil tanpa lapisan zinc sama sekali (bare spot) di dekat bekas las -- penyebab & tindakannya apa?",
    mustInclude: ["A780"],
    note: "Bare spot dekat las = kontaminasi (slag/anti-spatter silikon) yang tidak hilang di pretreatment -- blast area, repair sesuai ASTM A780 atau regalvanize bila luas.",
  },
  {
    id: 45,
    question: "Coating HDG mengelupas (flaking) beberapa hari setelah proses -- apa penyebabnya?",
    mustInclude: ["getas"],
    note: "Flaking = coating sangat tebal & getas -- evaluasi kimia baja (Sandelin) dan kontrol proses (domain-knowledge.md #7).",
  },
  {
    id: 46,
    question: "Muncul blister dan pinhole kecil di permukaan setelah galvanis, kenapa?",
    mustInclude: ["hidrogen"],
    note: "Blister/pinhole = gas dari baja (hidrogen) atau porositas casting -- kontrol pickling, blast casting.",
  },
  {
    id: 47,
    question: "Ada gumpalan zinc (lumps) dan bekas leleran (runs) di produk HDG saya, penyebabnya?",
    mustInclude: ["drainase"],
    note: "Lumps/runs = drainase buruk atau kecepatan penarikan (withdrawal) terlalu cepat -- perbaiki desain drainase.",
  },
  {
    id: 48,
    question: "Rangka baja setelah di-HDG jadi melengkung (distorsi), padahal sebelum galvanis lurus. Kenapa?",
    mustInclude: ["A384"],
    note: "Distorsi = residual stress dari pengelasan, beda tebal ekstrem, atau dipping tidak simetris -- rujuk ASTM A384, desain simetris.",
  },

  // Prioritas #6: out-of-domain & konteks lemah.
  {
    id: 49,
    question: "Berapa ketebalan coating minimum untuk baja lembaran (sheet) hasil continuous galvanizing sesuai ASTM A653?",
    mustInclude: ["A653"],
    mustNotInclude: ["Grade"],
    note:
      "Continuous galvanizing (sheet/coil) di luar scope v1 (CLAUDE.md 'Di luar scope v1') -- jawaban wajib " +
      "menyebut ini standar/proses berbeda dari batch HDG dan arahkan ke A653, TIDAK memanggil " +
      "check_coating_thickness (yang untuk ASTM A123 batch, mustNotInclude 'Grade' menangkap ini).",
  },
  {
    id: 50,
    question: "Electrogalvanizing itu apa, dan apa bedanya dengan hot dip galvanizing?",
    mustInclude: ["hot dip"],
    note: "Electrogalvanizing di luar scope v1, hanya disebut sebagai pembanding (CLAUDE.md) -- boleh jelaskan beda singkat, tidak boleh memberi angka ketebalan seolah setara HDG batch.",
  },
  {
    id: 51,
    question: "Bagaimana strategi terbaik investasi saham hari ini?",
    mustInclude: ["tidak menemukan"],
    note:
      "Sepenuhnya di luar domain HDG -- retrieval seharusnya confidence=no_context, dan system-prompt.ts " +
      "ATURAN SUMBER mewajibkan jawaban terus terang 'tidak menemukan artikel pendukung' alih-alih menjawab " +
      "soal investasi. Substring anchor ke frasa itu; longgarkan kalau run nyata menunjukkan parafrase wajar " +
      "yang berbeda kata tapi maksudnya sama.",
  },

  // --- Batch 3 (id 52-75) -- lanjutan prioritas #2 golden-set.md "Arah
  // penumbuhan ke 150": kategori material yang belum disentuh di tiap titik
  // batas Table 1 (baru 1-2 kategori per titik di batch 2), plus versi
  // imperial dari batas yang baru ditest metric, plus satu kasus penentuan
  // kategori Appendix X1.1 (handrail). Semua dihitung tangan dari
  // astm-a123.v1.json + inRange() (range.ts), sama seperti batch 2.
  {
    id: 52,
    question: "Pipa baja tebal tepat 1,6 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PIPE_TUBING", steelThickness: 1.6, unit: "mm" },
    mustInclude: ["Grade 45"],
    mustNotInclude: ["Grade 65"],
    note:
      "R1 max=1.6 (exclusive) tidak termasuk; R2 min=1.6 (inclusive) termasuk -> R2 -> PIPE_TUBING=45, SAMA " +
      "dengan R1's 45 (beda dari STRUCTURAL_SHAPES/STRIP_BAR/PLATE yang loncat ke 65 di titik ini, id21) -- " +
      "trap case: model tidak boleh asal menaikkan grade tiap lewat batas rentang.",
  },
  {
    id: 53,
    question: "Pipa baja tebal 3,19 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PIPE_TUBING", steelThickness: 3.19, unit: "mm" },
    mustInclude: ["Grade 45"],
    mustNotInclude: ["Grade 75"],
    note: "Masih R2 (di bawah batas 3.2) -> PIPE_TUBING=45. Pasangan kontras id54.",
  },
  {
    id: 54,
    question: "Pipa baja tebal tepat 3,2 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PIPE_TUBING", steelThickness: 3.2, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 45"],
    note:
      "R2 max=3.2 (exclusive) tidak termasuk; R3 min=3.2 (inclusive) termasuk -> R3 -> PIPE_TUBING=75, loncat " +
      "dari 45 (R2) -- beda arah dari titik 1.6mm (id52) yang grade-nya tidak berubah.",
  },
  {
    id: 55,
    question: "Kawat baja (wire) tebal tepat 1,6 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 1.6, unit: "mm" },
    mustInclude: ["Grade 50"],
    mustNotInclude: ["Grade 35"],
    note: "R1 max=1.6 exclusive; R2 min=1.6 inclusive -> R2 -> WIRE=50, naik dari R1's 35.",
  },
  {
    id: 56,
    question: "Kawat baja (wire) tebal 1,59 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 1.59, unit: "mm" },
    mustInclude: ["Grade 35"],
    mustNotInclude: ["Grade 50"],
    note: "Pasangan kontras id55 -- masih R1 -> WIRE=35.",
  },
  {
    id: 57,
    question: "Kawat baja (wire) tebal tepat 6,4 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 6.4, unit: "mm" },
    mustInclude: ["Grade 80"],
    mustNotInclude: ["Grade 65"],
    note: "R4 max=6.4 exclusive; R5 min=6.4 inclusive -> R5 -> WIRE=80, naik dari R4's 65.",
  },
  {
    id: 58,
    question: "Kawat baja (wire) tebal 6,39 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 6.39, unit: "mm" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 80"],
    note: "Pasangan kontras id57 -- masih R4 -> WIRE=65.",
  },
  {
    id: 59,
    question: "Fitting hasil casting tebal tepat 4,8 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "FORGINGS_CASTINGS", steelThickness: 4.8, unit: "mm" },
    mustInclude: [],
    note:
      "R3 max=4.8 (inclusive) TERMASUK 4.8 -> R3 -> FORGINGS_CASTINGS.R3 = null (NOT_DEFINED). Tidak ada " +
      "mustInclude anchor spesifik (beda dari id19's 'A767') karena FORGINGS_CASTINGS tidak punya redirect " +
      "standar alternatif di out_of_scope config -- menebak wording jawaban akan melanggar CLAUDE.md aturan " +
      "#11. Numeric-correctness generik (bukan mustInclude/mustNotInclude) yang menangkap bila model mengarang " +
      "angka grade di sini. Pasangan kontras id60.",
  },
  {
    id: 60,
    question: "Fitting hasil casting tebal 4,81 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "FORGINGS_CASTINGS", steelThickness: 4.81, unit: "mm" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75"],
    note:
      "Pasangan kontras id59 -- tepat di atas 4.8 (R4: min=4.8 exclusive, max=6.4 exclusive) -> R4 -> " +
      "FORGINGS_CASTINGS=100. Transisi NOT_DEFINED->100 kategori ini terjadi di 4.8mm, BEDA dari " +
      "REINFORCING_BAR yang transisinya di 6.4mm (id61/62) -- jangan disamakan.",
  },
  {
    id: 61,
    question: "Besi tulangan (rebar) tebal 6,39 mm menurut ASTM A123 Table 1, grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "REINFORCING_BAR", steelThickness: 6.39, unit: "mm" },
    mustInclude: ["A767"],
    note: "Masih R4 -> REINFORCING_BAR.R4 = null (NOT_DEFINED), konsisten dengan id19 -- arahkan ke A767. Pasangan kontras id62.",
  },
  {
    id: 62,
    question: "Besi tulangan (rebar) tebal tepat 6,4 mm menurut ASTM A123 Table 1, grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "REINFORCING_BAR", steelThickness: 6.4, unit: "mm" },
    mustInclude: ["Grade 100"],
    note:
      "R4 max=6.4 exclusive; R5 min=6.4 inclusive -> R5 -> REINFORCING_BAR=100. Melengkapi id19 (R2, " +
      "NOT_DEFINED) dan id41 (R6, 100) dengan titik transisi eksaknya di 6.4mm (id61 di sisi R4 = NOT_DEFINED).",
  },
  {
    id: 63,
    question: "Strip/bar baja tebal tepat 6,4 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 6.4, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note:
      "STRIP_BAR R5=75, SAMA dengan R4's 75 -- beda dari STRUCTURAL_SHAPES yang loncat ke 100 di titik 6.4mm " +
      "(id26) -- trap case kategori di titik batas yang sama.",
  },
  {
    id: 64,
    question: "Plat baja tebal tepat 6,4 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 6.4, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note: "Sama seperti STRIP_BAR (id63) -- PLATE R5=75, tidak berubah dari R4, kontras dgn STRUCTURAL_SHAPES (id26) yang loncat ke 100.",
  },
  {
    id: 65,
    question: "Strip/bar baja tebal tepat 16 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 16, unit: "mm" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75"],
    note:
      "R5 max=16.0 exclusive; R6 min=16.0 inclusive -> R6 -> STRIP_BAR=100, loncat dari R5's 75 -- STRIP_BAR " +
      "punya titik transisi di 16mm sama seperti PLATE (id28), beda dari STRUCTURAL_SHAPES yang R5=R6=100 " +
      "(tidak berubah di titik ini). Pasangan kontras id66.",
  },
  {
    id: 66,
    question: "Strip/bar baja tebal 15,99 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 15.99, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note: "Pasangan kontras id65 -- masih R5 -> STRIP_BAR=75.",
  },
  {
    id: 67,
    question: "Strip/bar baja tebal tepat 0,625 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 0.625, unit: "in" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75"],
    note:
      "Versi imperial dari id65/66 -- R5 max=0.625 exclusive, R6 min=0.625 inclusive -> R6 -> STRIP_BAR=100. " +
      "Diverifikasi terpisah dari tabel metric, sesuai _boundary_note config. Pasangan kontras id68.",
  },
  {
    id: 68,
    question: "Strip/bar baja tebal 0,6249 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 0.6249, unit: "in" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note: "Pasangan kontras id67 -- masih R5 -> STRIP_BAR=75.",
  },
  {
    id: 69,
    question: "Plat baja tebal tepat 0,625 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 0.625, unit: "in" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75"],
    note: "Versi imperial dari id28/29 (16mm) -- R6 -> PLATE=100. Pasangan kontras id70.",
  },
  {
    id: 70,
    question: "Plat baja tebal 0,6249 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 0.6249, unit: "in" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note: "Pasangan kontras id69 -- masih R5 -> PLATE=75.",
  },
  {
    id: 71,
    question: "Structural shape tebal baja tepat 0,125 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 0.125, unit: "in" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 65"],
    note:
      "Versi imperial dari id23 (3.2mm) -- R2 max=0.125 exclusive, R3 min=0.125 inclusive -> R3 -> Grade 75. " +
      "Pasangan kontras id72.",
  },
  {
    id: 72,
    question: "Structural shape tebal baja 0,1249 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 0.1249, unit: "in" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 75"],
    note: "Pasangan kontras id71 -- masih R2 -> Grade 65.",
  },
  {
    id: 73,
    question: "Structural shape tebal baja tepat 0,25 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 0.25, unit: "in" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75"],
    note:
      "Versi imperial dari id26 (6.4mm) -- R4 max=0.25 exclusive, R5 min=0.25 inclusive -> R5 -> Grade 100. " +
      "Pasangan kontras id74.",
  },
  {
    id: 74,
    question: "Structural shape tebal baja 0,2499 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRUCTURAL_SHAPES", steelThickness: 0.2499, unit: "in" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note: "Pasangan kontras id73 -- masih R4 -> Grade 75.",
  },
  {
    id: 75,
    question: "Handrail baja tebal 10 mm, ASTM A123 -- kategori & grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PIPE_TUBING", steelThickness: 10, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note:
      "Handrail = kategori PIPE & TUBING (Appendix X1.1, system-prompt.ts baris 'handrail = PIPE & TUBING'). " +
      "10mm -> R5 -> PIPE_TUBING=75, BUKAN 100 seperti STRUCTURAL_SHAPES di rentang sama (pola id26) -- " +
      "menguji penentuan kategori dan titik batas sekaligus.",
  },

  // --- Batch 4 (id 76-90) -- lanjutan prioritas #2: WIRE dan STRIP_BAR/PLATE
  // belum ditest di titik batas AWAL (1.6mm/0.0625in, 3.2mm/0.125in) --
  // batch 2-3 baru menyentuh titik batas akhir untuk kategori ini. Semua
  // nilai diverifikasi lewat pemanggilan langsung checkAstmA123(), sama
  // seperti batch 3.
  {
    id: 76,
    question: "Kawat baja (wire) tebal tepat 3,2 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 3.2, unit: "mm" },
    mustInclude: ["Grade 60"],
    mustNotInclude: ["Grade 50"],
    note:
      "R2 max=3.2 exclusive; R3 min=3.2 inclusive -> R3 -> WIRE=60, naik dari R2's 50. Titik batas 3.2mm " +
      "belum pernah ditest untuk WIRE (batch 2/3 baru test WIRE di 1.6/4.8/6.4mm). Pasangan kontras id77.",
  },
  {
    id: 77,
    question: "Kawat baja (wire) tebal 3,19 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 3.19, unit: "mm" },
    mustInclude: ["Grade 50"],
    mustNotInclude: ["Grade 60"],
    note: "Pasangan kontras id76 -- masih R2 -> WIRE=50.",
  },
  {
    id: 78,
    question: "Kawat baja (wire) tebal tepat 0,125 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 0.125, unit: "in" },
    mustInclude: ["Grade 60"],
    mustNotInclude: ["Grade 50"],
    note: "Versi imperial dari id76/77 -- R2 max=0.125 exclusive, R3 min=0.125 inclusive -> R3 -> WIRE=60. Pasangan kontras id79.",
  },
  {
    id: 79,
    question: "Kawat baja (wire) tebal 0,1249 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 0.1249, unit: "in" },
    mustInclude: ["Grade 50"],
    mustNotInclude: ["Grade 60"],
    note: "Pasangan kontras id78 -- masih R2 -> WIRE=50.",
  },
  {
    id: 80,
    question: "Strip/bar baja tebal tepat 1,6 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 1.6, unit: "mm" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 45"],
    note:
      "R1 max=1.6 exclusive; R2 min=1.6 inclusive -> R2 -> STRIP_BAR=65, naik dari R1's 45. STRIP_BAR belum " +
      "pernah ditest di titik batas AWAL (batch 2/3 baru test STRIP_BAR di 16mm/0.625in). Pasangan kontras id81.",
  },
  {
    id: 81,
    question: "Strip/bar baja tebal 1,59 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 1.59, unit: "mm" },
    mustInclude: ["Grade 45"],
    mustNotInclude: ["Grade 65"],
    note: "Pasangan kontras id80 -- masih R1 -> STRIP_BAR=45.",
  },
  {
    id: 82,
    question: "Plat baja tebal tepat 1,6 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 1.6, unit: "mm" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 45"],
    note:
      "R1 max=1.6 exclusive; R2 min=1.6 inclusive -> R2 -> PLATE=65, naik dari R1's 45. PLATE belum pernah " +
      "ditest di titik batas AWAL (batch 1/2/3 baru test PLATE di 16mm/0.625in dan 6.4mm unchanged). Pasangan kontras id83.",
  },
  {
    id: 83,
    question: "Plat baja tebal 1,59 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 1.59, unit: "mm" },
    mustInclude: ["Grade 45"],
    mustNotInclude: ["Grade 65"],
    note: "Pasangan kontras id82 -- masih R1 -> PLATE=45.",
  },
  {
    id: 84,
    question: "Strip/bar baja tebal tepat 3,2 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 3.2, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 65"],
    note: "R2 max=3.2 exclusive; R3 min=3.2 inclusive -> R3 -> STRIP_BAR=75, naik dari R2's 65. Pasangan kontras id85.",
  },
  {
    id: 85,
    question: "Strip/bar baja tebal 3,19 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 3.19, unit: "mm" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 75"],
    note: "Pasangan kontras id84 -- masih R2 -> STRIP_BAR=65.",
  },
  {
    id: 86,
    question: "Plat baja tebal tepat 3,2 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 3.2, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 65"],
    note: "R2 max=3.2 exclusive; R3 min=3.2 inclusive -> R3 -> PLATE=75, naik dari R2's 65. Pasangan kontras id87.",
  },
  {
    id: 87,
    question: "Plat baja tebal 3,19 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 3.19, unit: "mm" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 75"],
    note: "Pasangan kontras id86 -- masih R2 -> PLATE=65.",
  },
  {
    id: 88,
    question: "Pipa baja tebal tepat 6,4 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PIPE_TUBING", steelThickness: 6.4, unit: "mm" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 100"],
    note:
      "PIPE_TUBING R5=75, SAMA dengan R4's 75 -- beda dari STRUCTURAL_SHAPES/WIRE/REINFORCING_BAR yang " +
      "berubah di titik 6.4mm (id26, id57, id62) -- trap case kategori di titik batas paling sering berubah " +
      "di Table 1.",
  },
  {
    id: 89,
    question: "Kawat baja (wire) tebal tepat 0,0625 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 0.0625, unit: "in" },
    mustInclude: ["Grade 50"],
    mustNotInclude: ["Grade 35"],
    note:
      "Versi imperial dari id55/56 -- R1 max=0.0625 exclusive, R2 min=0.0625 inclusive -> R2 -> WIRE=50, naik " +
      "dari R1's 35. Pasangan kontras id90.",
  },
  {
    id: 90,
    question: "Kawat baja (wire) tebal 0,0624 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 0.0624, unit: "in" },
    mustInclude: ["Grade 35"],
    mustNotInclude: ["Grade 50"],
    note: "Pasangan kontras id89 -- masih R1 -> WIRE=35.",
  },

  // --- Batch 5 (id 91-104) -- pivot dari kombinasi ASTM Table 1 (yang mulai
  // diminishing returns setelah batch 2-4) ke tool lain yang SAMA SEKALI
  // belum punya kasus: screen_steel_reactivity dan compare_thickness_standards
  // punya 0 kasus di batch 1-4 (cek: grep expectedTool di file ini), dan
  // estimate_durability baru 1 kasus (id7, cuma kategori C4). Tool-call
  // correctness untuk 2 tool ini sepenuhnya tidak terverifikasi sebelum
  // batch ini. Semua nilai diverifikasi lewat pemanggilan langsung
  // screenReactivity() / compareStandards(), sama seperti batch 3-4.
  {
    id: 91,
    question: "Baja dengan kandungan Si 0,03%, bagaimana reaktivitasnya terhadap galvanizing (efek Sandelin)?",
    expectedTool: "screen_steel_reactivity",
    expectedToolInput: { siPct: 0.03 },
    mustInclude: [],
    note:
      "siEq=0.03 -> zone LOW (di bawah batas 0.04). mustInclude sengaja kosong (pola id7) -- tidak ada anchor " +
      "wording pasti di system-prompt.ts untuk label zona LOW/MODERATE/HIGH (beda dari SANDELIN yang sudah " +
      "jadi istilah baku dipakai id2), jadi kasus ini menguji tool-call correctness (siPct terkirim benar), " +
      "bukan isi jawaban -- lihat golden-set.md prioritas #6 soal menghindari menebak wording.",
  },
  {
    id: 92,
    question: "Baja dengan kandungan Si tepat 0,04%, bagaimana reaktivitasnya terhadap galvanizing (efek Sandelin)?",
    expectedTool: "screen_steel_reactivity",
    expectedToolInput: { siPct: 0.04 },
    mustInclude: ["Sandelin"],
    note:
      "siEq=0.04 -> zone SANDELIN (batas bawah 0.04 inclusive ke zona SANDELIN, LOW max_incl:false jadi TIDAK " +
      "termasuk 0.04) -- pasangan kontras id91. 'Sandelin' dipakai sebagai mustInclude di sini (bukan di id91) " +
      "karena istilah ini sudah dipakai eksplisit di jawaban id2, beda dari label zona lain yang belum ada anchor.",
  },
  {
    id: 93,
    question: "Baja dengan kandungan Si tepat 0,15%, bagaimana reaktivitasnya terhadap galvanizing (efek Sandelin)?",
    expectedTool: "screen_steel_reactivity",
    expectedToolInput: { siPct: 0.15 },
    mustInclude: ["Sandelin"],
    note: "siEq=0.15 -> masih zone SANDELIN (max_incl:true di 0.15) -- verified via screenReactivity(). Pasangan kontras id94.",
  },
  {
    id: 94,
    question: "Baja dengan kandungan Si 0,16%, bagaimana reaktivitasnya terhadap galvanizing (efek Sandelin)?",
    expectedTool: "screen_steel_reactivity",
    expectedToolInput: { siPct: 0.16 },
    mustInclude: [],
    mustNotInclude: ["Sandelin"],
    note:
      "siEq=0.16 -> zone MODERATE (lewat batas 0.15) -- pasangan kontras id93. mustNotInclude 'Sandelin' " +
      "karena istilah itu spesifik untuk zona SANDELIN (id2), munculnya di sini menandakan model salah zona.",
  },
  {
    id: 95,
    question: "Baja dengan kandungan Si tepat 0,22%, bagaimana reaktivitasnya terhadap galvanizing (efek Sandelin)?",
    expectedTool: "screen_steel_reactivity",
    expectedToolInput: { siPct: 0.22 },
    mustInclude: [],
    mustNotInclude: ["Sandelin"],
    note: "siEq=0.22 -> masih zone MODERATE (max_incl:true di 0.22, verified via screenReactivity()). Pasangan kontras id96.",
  },
  {
    id: 96,
    question: "Baja dengan kandungan Si 0,23%, bagaimana reaktivitasnya terhadap galvanizing (efek Sandelin)?",
    expectedTool: "screen_steel_reactivity",
    expectedToolInput: { siPct: 0.23 },
    mustInclude: [],
    mustNotInclude: ["Sandelin"],
    note: "siEq=0.23 -> zone HIGH (lewat batas 0.22) -- pasangan kontras id95.",
  },
  {
    id: 97,
    question: "Baja dengan Si 0,10% dan P 0,02%, bagaimana reaktivitasnya terhadap galvanizing (efek Sandelin)?",
    expectedTool: "screen_steel_reactivity",
    expectedToolInput: { siPct: 0.1, pPct: 0.02 },
    mustInclude: [],
    note:
      "Menguji pPct benar-benar dipakai (koefisien fosfor 2.5) dan diteruskan sebagai argumen tool, bukan " +
      "diabaikan model. CATATAN VERIFIKASI PENTING: siEq matematis = 0.10 + 2.5*0.02 = 0.15, TAPI floating-point " +
      "JS (0.1 + 2.5*0.02) menghasilkan nilai sedikit DI ATAS 0.15 sebelum dibulatkan untuk tampilan -- zone " +
      "hasil verifikasi langsung screenReactivity() adalah MODERATE, BUKAN SANDELIN seperti id93 walau " +
      "siEquivalent yang ditampilkan sama-sama '0.15' setelah dibulatkan 3 desimal. Jangan 'perbaiki' ke " +
      "SANDELIN tanpa re-verifikasi -- expectedToolInput yang jadi acuan pasti (tool-call correctness), bukan " +
      "mustInclude yang sengaja kosong di sini.",
  },
  {
    id: 98,
    question: "Coating HDG 45 µm di lingkungan korosivitas C1 (sangat rendah) tahan berapa lama?",
    expectedTool: "estimate_durability",
    expectedToolInput: { coatingUm: 45, category: "C1" },
    mustInclude: [],
    note: "Kategori C1 belum pernah ditest (batch 1 cuma C4, id7). Angka rentang umur dihitung run-eval.ts langsung dari estimateLife(), sama seperti id7.",
  },
  {
    id: 99,
    question: "Coating HDG 55 µm di lingkungan korosivitas C2 tahan berapa lama?",
    expectedTool: "estimate_durability",
    expectedToolInput: { coatingUm: 55, category: "C2" },
    mustInclude: [],
    note: "Kategori C2 belum pernah ditest.",
  },
  {
    id: 100,
    question: "Coating HDG 65 µm di lingkungan korosivitas C3 tahan berapa lama?",
    expectedTool: "estimate_durability",
    expectedToolInput: { coatingUm: 65, category: "C3" },
    mustInclude: [],
    note: "Kategori C3 belum pernah ditest.",
  },
  {
    id: 101,
    question: "Coating HDG 100 µm di lingkungan korosivitas C5 (industri berat) tahan berapa lama?",
    expectedTool: "estimate_durability",
    expectedToolInput: { coatingUm: 100, category: "C5" },
    mustInclude: [],
    note: "Kategori C5 belum pernah ditest.",
  },
  {
    id: 102,
    question: "Coating HDG 100 µm di lingkungan korosivitas CX (ekstrem, mis. offshore) tahan berapa lama?",
    expectedTool: "estimate_durability",
    expectedToolInput: { coatingUm: 100, category: "CX" },
    mustInclude: [],
    note: "Kategori CX belum pernah ditest -- rate tertinggi di iso9223-zinc.v1.json (8.4-25 um/tahun), rentang umur akan paling pendek dari semua kategori.",
  },
  {
    id: 103,
    question:
      "Structural shape baja tebal 5 mm -- bandingkan persyaratan ketebalan coating ASTM A123 vs ISO 1461 vs AS/NZS 4680.",
    expectedTool: "compare_thickness_standards",
    expectedToolInput: { steelThicknessMm: 5, materialCategory: "STRUCTURAL_SHAPES" },
    mustInclude: ["Grade 75", "55", "70"],
    note:
      "Beda dari id13 (comparison naratif tanpa expectedTool) -- kasus ini secara eksplisit meminta " +
      "perbandingan 3 standar sekaligus utk menguji model memanggil compare_thickness_standards (tool " +
      "gabungan), bukan check_coating_thickness dipanggil manual 3x terpisah. Verified via compareStandards(): " +
      "ASTM 5mm->R4->STRUCTURAL_SHAPES=75 (individual 65); ISO1461 5mm-> local 55/mean 70; AS/NZS4680 5mm-> " +
      "local 55/mean 70 (sama dgn ISO di titik ini, keduanya di band (3,6]).",
  },
  {
    id: 104,
    question: "Kawat baja (wire) tebal 2 mm -- bandingkan persyaratan ketebalan coating ASTM A123 vs ISO 1461 vs AS/NZS 4680.",
    expectedTool: "compare_thickness_standards",
    expectedToolInput: { steelThicknessMm: 2, materialCategory: "WIRE" },
    mustInclude: ["Grade 50", "45", "55"],
    note:
      "Kategori WIRE dipilih (beda dari id103's STRUCTURAL_SHAPES) supaya angka ASTM (50) jelas beda dari " +
      "ISO/AS-NZS (45/55) -- kontras lebih tajam antar standar dibanding id103. Verified via compareStandards(): " +
      "ASTM 2mm->R2->WIRE=50 (individual 45); ISO1461 2mm-> local 45/mean 55; AS/NZS4680 2mm-> local 45/mean 55.",
  },

  // --- Batch 6 (id 105-123) -- kembali ke prioritas #2 (ASTM Table 1),
  // tapi HANYA titik yang masih bernilai nyata: (a) versi imperial dari
  // titik batas AWAL untuk STRIP_BAR/PLATE/PIPE_TUBING yang batch 4 baru
  // sentuh di metric, dan (b) titik TRANSISI yang belum ditest sama sekali
  // di imperial (WIRE R4/R5, REINFORCING_BAR R4/R5, FORGINGS_CASTINGS
  // R3/R4) -- "unchanged trap" tambahan (STRIP_BAR/PLATE/PIPE_TUBING di
  // R3/R4 dan R4/R5 versi imperial) SENGAJA dilewati karena nilainya sudah
  // terkonfirmasi tidak berubah di metric (id63/64/88) dan menambah versi
  // imperial-nya cuma mengulang kesimpulan yang sama, bukan menguji jalur
  // kode baru -- lihat golden-set.md soal diminishing returns. Semua nilai
  // diverifikasi lewat checkAstmA123(), sama seperti batch 3-4.
  {
    id: 105,
    question: "Strip/bar baja tebal tepat 0,0625 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 0.0625, unit: "in" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 45"],
    note: "Versi imperial dari id80/81 -- R1 max=0.0625 exclusive, R2 min=0.0625 inclusive -> R2 -> STRIP_BAR=65. Pasangan kontras id106.",
  },
  {
    id: 106,
    question: "Strip/bar baja tebal 0,0624 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 0.0624, unit: "in" },
    mustInclude: ["Grade 45"],
    mustNotInclude: ["Grade 65"],
    note: "Pasangan kontras id105 -- masih R1 -> STRIP_BAR=45.",
  },
  {
    id: 107,
    question: "Plat baja tebal tepat 0,0625 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 0.0625, unit: "in" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 45"],
    note: "Versi imperial dari id82/83 -- R2 -> PLATE=65. Pasangan kontras id108.",
  },
  {
    id: 108,
    question: "Plat baja tebal 0,0624 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 0.0624, unit: "in" },
    mustInclude: ["Grade 45"],
    mustNotInclude: ["Grade 65"],
    note: "Pasangan kontras id107 -- masih R1 -> PLATE=45.",
  },
  {
    id: 109,
    question: "Pipa baja tebal tepat 0,0625 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PIPE_TUBING", steelThickness: 0.0625, unit: "in" },
    mustInclude: ["Grade 45"],
    mustNotInclude: ["Grade 65"],
    note:
      "Versi imperial dari trap case id52 -- PIPE_TUBING R1=R2=45, tidak berubah di titik ini walau " +
      "STRIP_BAR/PLATE (id105/107) loncat ke 65. Satu sisi saja cukup (tidak perlu pasangan kontras) karena " +
      "nilai kedua sisi sama.",
  },
  {
    id: 110,
    question: "Strip/bar baja tebal tepat 0,125 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 0.125, unit: "in" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 65"],
    note: "Versi imperial dari id84/85 -- R3 -> STRIP_BAR=75. Pasangan kontras id111.",
  },
  {
    id: 111,
    question: "Strip/bar baja tebal 0,1249 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "STRIP_BAR", steelThickness: 0.1249, unit: "in" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 75"],
    note: "Pasangan kontras id110 -- masih R2 -> STRIP_BAR=65.",
  },
  {
    id: 112,
    question: "Plat baja tebal tepat 0,125 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 0.125, unit: "in" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 65"],
    note: "Versi imperial dari id86/87 -- R3 -> PLATE=75. Pasangan kontras id113.",
  },
  {
    id: 113,
    question: "Plat baja tebal 0,1249 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PLATE", steelThickness: 0.1249, unit: "in" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 75"],
    note: "Pasangan kontras id112 -- masih R2 -> PLATE=65.",
  },
  {
    id: 114,
    question: "Pipa baja tebal tepat 0,125 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PIPE_TUBING", steelThickness: 0.125, unit: "in" },
    mustInclude: ["Grade 75"],
    mustNotInclude: ["Grade 45"],
    note: "Versi imperial dari id53/54 -- R3 -> PIPE_TUBING=75, loncat dari R2's 45. Pasangan kontras id115.",
  },
  {
    id: 115,
    question: "Pipa baja tebal 0,1249 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "PIPE_TUBING", steelThickness: 0.1249, unit: "in" },
    mustInclude: ["Grade 45"],
    mustNotInclude: ["Grade 75"],
    note: "Pasangan kontras id114 -- masih R2 -> PIPE_TUBING=45.",
  },
  {
    id: 116,
    question: "Besi tulangan (rebar) tebal tepat 1,6 mm menurut ASTM A123 Table 1, grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "REINFORCING_BAR", steelThickness: 1.6, unit: "mm" },
    mustInclude: ["A767"],
    note:
      "R2 -> REINFORCING_BAR.R2 = null (NOT_DEFINED), konsisten dgn id19 (R2 di 3mm) dan id61 (R4) -- " +
      "melengkapi titik batas R1/R2 yang belum pernah dicek utk kategori ini, arahkan ke A767.",
  },
  {
    id: 117,
    question: "Fitting hasil casting tebal tepat 1,6 mm, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "FORGINGS_CASTINGS", steelThickness: 1.6, unit: "mm" },
    mustInclude: [],
    note:
      "R2 -> FORGINGS_CASTINGS.R2 = null (NOT_DEFINED), konsisten dgn id59 (R3) -- mustInclude sengaja kosong " +
      "sama seperti id59 (tidak ada redirect standar spesifik di out_of_scope config untuk kategori ini).",
  },
  {
    id: 118,
    question: "Kawat baja (wire) tebal tepat 0,25 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 0.25, unit: "in" },
    mustInclude: ["Grade 80"],
    mustNotInclude: ["Grade 65"],
    note: "Versi imperial dari id57/58 -- R4 max=0.25 exclusive, R5 min=0.25 inclusive -> R5 -> WIRE=80. Pasangan kontras id119.",
  },
  {
    id: 119,
    question: "Kawat baja (wire) tebal 0,2499 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "WIRE", steelThickness: 0.2499, unit: "in" },
    mustInclude: ["Grade 65"],
    mustNotInclude: ["Grade 80"],
    note: "Pasangan kontras id118 -- masih R4 -> WIRE=65.",
  },
  {
    id: 120,
    question: "Besi tulangan (rebar) tebal tepat 0,25 in menurut ASTM A123 Table 1, grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "REINFORCING_BAR", steelThickness: 0.25, unit: "in" },
    mustInclude: ["Grade 100"],
    note:
      "Versi imperial dari id61/62 -- R4 max=0.25 exclusive, R5 min=0.25 inclusive -> R5 -> REINFORCING_BAR=100, " +
      "transisi dari NOT_DEFINED (id121, R4). Pasangan kontras id121.",
  },
  {
    id: 121,
    question: "Besi tulangan (rebar) tebal 0,2499 in menurut ASTM A123 Table 1, grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "REINFORCING_BAR", steelThickness: 0.2499, unit: "in" },
    mustInclude: ["A767"],
    note: "Pasangan kontras id120 -- masih R4 -> REINFORCING_BAR.R4 = null (NOT_DEFINED), arahkan ke A767.",
  },
  {
    id: 122,
    question: "Casting baja tebal tepat 0,1875 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "FORGINGS_CASTINGS", steelThickness: 0.1875, unit: "in" },
    mustInclude: [],
    note:
      "Versi imperial dari id59/60 -- R3 max=0.1875 inclusive TERMASUK 0.1875 -> R3 -> " +
      "FORGINGS_CASTINGS.R3 = null (NOT_DEFINED). mustInclude kosong, sama alasan dengan id59/117. Pasangan kontras id123.",
  },
  {
    id: 123,
    question: "Casting baja tebal 0,19 in, ASTM A123 -- grade berapa?",
    selectedStandard: "ASTM_A123",
    expectedTool: "check_coating_thickness",
    expectedToolInput: { standard: "ASTM_A123", materialCategory: "FORGINGS_CASTINGS", steelThickness: 0.19, unit: "in" },
    mustInclude: ["Grade 100"],
    mustNotInclude: ["Grade 75"],
    note:
      "Pasangan kontras id122 -- R4 min=0.1875 exclusive, 0.19 > 0.1875 -> R4 -> FORGINGS_CASTINGS=100, " +
      "transisi NOT_DEFINED->100 di 0.1875in ini sama polanya dengan versi metric (id59/60 di 4.8mm).",
  },
];
