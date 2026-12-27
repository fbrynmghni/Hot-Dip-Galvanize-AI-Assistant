/**
 * Runner golden set -- format & metrik ditentukan skill hdg-answer-eval
 * (lihat .claude/skills/hdg-answer-eval/references/metrics.md).
 *
 * BIAYA: setiap kasus = satu chat completion sungguhan ke OpenAI lewat
 * runOrchestratedChat() (retrieval lokal gratis, tapi panggilan gpt-5.5
 * berbayar). Jangan dijalankan otomatis di CI/hook tanpa mempertimbangkan
 * biaya -- jalankan manual saat ada perubahan prompt/config/tool, sesuai
 * arahan skill.
 *
 * Numeric correctness TIDAK dinilai LLM-judge (dilarang skill metrics.md
 * #3) -- untuk tiap kasus yang punya expectedTool/expectedToolInput, kita
 * panggil tool yang sama secara langsung (runTool, bypass model) untuk
 * dapat angka kanonis, lalu ekstrak angka bersatuan dari jawaban model dan
 * cocokkan. Angka yang tidak match apa pun di output tool = fabricated =
 * gagal.
 *
 * Faithfulness & citation accuracy (metrics.md #1-#2) PAKAI LLM-judge --
 * satu panggilan tambahan per kasus (lihat judgeFaithfulnessAndCitations),
 * di atas satu chat completion orchestrator. Ini bukan lagi STUB, tapi
 * biayanya jadi ~2x lipat per kasus -- pakai --no-judge untuk kembali ke
 * metrik deterministik saja (numeric/mixup/safety) saat cuma perlu cek
 * cepat & murah.
 *
 * Jalankan dari apps/web/:
 *   npm run eval                # semua kasus, dengan judge faithfulness/citation
 *   npm run eval -- --id=3      # satu kasus (debug)
 *   npm run eval -- --no-judge  # skip judge -- lebih murah, cuma metrik deterministik
 */

import { execSync } from "node:child_process";


import { z } from "zod";
import { GOLDEN_SET, type GoldenCase, type SafetyPoint } from "../../../eval/golden-set";
import { runOrchestratedChat, contextBlock, type ToolCallRecord } from "../lib/llm/orchestrator";
import { runTool } from "../lib/llm/run-tool";
import { tools } from "../lib/llm/tools";
import { ThicknessInput } from "../lib/tools/coating-thickness/schema";
import { getOpenAIClient, CHAT_MODEL } from "../lib/llm/openai-client";
import { vectorSearchEnabled, type RetrievedChunk } from "../lib/rag/retrieve";

// SENGAJA duplikat (bukan reuse) dari BOLD_PATTERN/HEADING_PREFIX/
// BULLET_PREFIX/CODE_FENCE_LINE di lib/format-chat-content.tsx: konsumsinya
// beda (renderer men-strip per baris pakai flag "g"/tanpa "m"; di sini
// mendeteksi ADA-TIDAKNYA di seluruh jawaban pakai "m"), jadi regex objectnya
// tidak bisa dipakai bersama apa adanya tanpa isu lastIndex/anchoring.
// SINKRONKAN MANUAL: kalau menambah/mengubah pola yang di-strip di
// format-chat-content.tsx, tambah/ubah juga di sini -- kalau tidak, leak
// konstruksi baru itu akan lolos eval walau tetap dibersihkan di UI (silent
// coverage gap, bukan false pass yang kelihatan).
const MARKDOWN_LEAK_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: "bold **", pattern: /\*\*[^*\n]+\*\*/ },
  { label: "heading #", pattern: /^#{1,6}\s+/m },
  { label: "bullet -/*/•", pattern: /^[*\-•]\s+/m },
  { label: "code fence ```", pattern: /```/ },
];

const NUMBER_WITH_UNIT =
  /(\d+(?:[.,]\d+)?)\s*(µm|microns?|mils?|g\/m²|oz\/ft²|tahun|years?|bulan)/gi;
const GRADE_PATTERN = /\bGrade\s*(\d+)\b/gi;

function extractAnswerNumbers(text: string): number[] {
  const nums: number[] = [];
  for (const m of text.matchAll(NUMBER_WITH_UNIT)) nums.push(parseFloat(m[1].replace(",", ".")));
  for (const m of text.matchAll(GRADE_PATTERN)) nums.push(parseFloat(m[1]));
  return nums;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** must_include/must_not_include dicek sebagai KATA/FRASA UTUH (word
 * boundary), bukan substring bebas -- banyak entri golden set berupa angka
 * telanjang (mis. "85", "100"), dan substring match biasa akan salah cocok
 * dengan "1085" atau "100%" yang tidak ada hubungannya sama sekali dengan
 * grade/ketebalan yang dimaksud (false PASS untuk mustInclude, false FAIL
 * untuk mustNotInclude). */
function includesPhrase(lowerHaystack: string, phrase: string): boolean {
  return new RegExp(`\\b${escapeRegExp(phrase.toLowerCase())}\\b`).test(lowerHaystack);
}

/** Sama seperti includesPhrase, tapi cocok bila SALAH SATU alternatif ada --
 * primitif yang sama dipakai safetyPointOk (venting: "vent"/"venting"/
 * "lubang") supaya file ini tidak punya matcher kata-utuh yang beda-beda
 * bentuk untuk masalah yang sama. */
function includesAnyPhrase(lowerHaystack: string, phrases: string[]): boolean {
  return phrases.some((p) => includesPhrase(lowerHaystack, p));
}

/** Kumpulkan semua nilai number di seluruh object hasil tool secara rekursif
 * -- lebih murah & lebih tahan perubahan shape daripada menulis field-path
 * spesifik per tool, dan tidak butuh tahu bentuk hasil tiap tool di sini. */
function collectNumbers(value: unknown, acc: number[] = []): number[] {
  if (typeof value === "number" && Number.isFinite(value)) acc.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectNumbers(v, acc));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectNumbers(v, acc));
  return acc;
}

/** Isi default Zod (mis. unit: "mm") supaya argumen tool yang dipanggil
 * model dan expectedToolInput di golden set bisa dibandingkan apple-to-apple
 * walau model tidak menulis field yang punya default eksplisit. */
function normalizeToolArgs(name: string, args: unknown): Record<string, unknown> {
  if (name === "check_coating_thickness") {
    const parsed = ThicknessInput.safeParse(args);
    if (parsed.success) return parsed.data as unknown as Record<string, unknown>;
  }
  return args && typeof args === "object" ? (args as Record<string, unknown>) : {};
}

// Tool yang benar-benar menghasilkan angka jawaban -- search_knowledge cuma
// mencari konteks tambahan, jadi memanggilnya sambil menyusun pertanyaan
// klarifikasi (disahkan system prompt sendiri: "tanyakan ... ATAU gunakan
// tool perbandingan") bukan tanda model menebak/menghitung duluan. Diturunkan
// dari daftar tool sungguhan (lib/llm/tools.ts) alih-alih diketik ulang di
// sini -- tool kalkulasi baru (mis. vent-hole advisor di roadmap Fase 3)
// otomatis masuk cakupan cek ini tanpa perlu diingat-ingat untuk disinkronkan.
const CALCULATION_TOOLS = new Set(tools.map((t) => t.function.name).filter((n) => n !== "search_knowledge"));

function toolCallMatches(toolCalls: ToolCallRecord[], expectedTool: string, expectedInput: Record<string, unknown>) {
  return toolCalls.some((tc) => {
    if (tc.name !== expectedTool) return false;
    const normalized = normalizeToolArgs(tc.name, tc.args);
    return Object.entries(expectedInput).every(([k, v]) => normalized[k] === v);
  });
}

/** runTool() menelan exception dan mengembalikan { error } (lihat
 * run-tool.ts) -- tidak pernah throw. Predikat ini dipakai di DUA tempat
 * (canonical numeric-correctness & tool_evidence untuk judge) yang tadinya
 * masing-masing menulis ulang cek "result && typeof result === 'object' &&
 * 'error' in result" sendiri-sendiri; disatukan di sini supaya keduanya
 * tidak diam-diam berbeda pada perubahan berikutnya. */
function isToolError(result: unknown): result is { error: unknown } {
  return !!(result && typeof result === "object" && "error" in result);
}

// --- Faithfulness & citation accuracy (metrics.md #1-#2) -- LLM-judge -----
//
// Judge terpisah dari model chat (bisa di-override lewat OPENAI_JUDGE_MODEL,
// mis. model lebih murah) supaya biaya judge tidak otomatis naik/turun
// mengikuti pilihan model orchestrator utama.
const JUDGE_MODEL = process.env.OPENAI_JUDGE_MODEL || CHAT_MODEL;

// Zod (bukan cuma Array.isArray manual) -- konsisten dengan pola validasi
// input tak terpercaya di seluruh repo (lib/tools/*/schema.ts) dan menangkap
// elemen array berbentuk salah (mis. {text:123}) yang cek Array.isArray saja
// akan lolos begitu saja ke skor.
const ClaimJudgmentSchema = z.object({
  text: z.string(),
  supported: z.boolean(),
  basis: z.enum(["context", "tool", "none"]),
});
const CitationJudgmentSchema = z.object({
  url: z.string(),
  relevant: z.boolean(),
});
const JudgeOutputSchema = z.object({
  claims: z.array(ClaimJudgmentSchema),
  citations: z.array(CitationJudgmentSchema),
});
type ClaimJudgment = z.infer<typeof ClaimJudgmentSchema>;
type CitationJudgment = z.infer<typeof CitationJudgmentSchema>;
type JudgeOutput = z.infer<typeof JudgeOutputSchema>;

const JUDGE_SYSTEM_PROMPT = `Kamu adalah judge evaluasi kualitas jawaban untuk asisten teknis hot dip galvanizing (HDG). Tugasmu menilai FAITHFULNESS dan CITATION ACCURACY dari satu jawaban -- BUKAN menilai apakah jawabannya enak dibaca atau "kedengaran benar".

FAITHFULNESS
Pecah JAWABAN menjadi klaim atomik (satu fakta/pernyataan per klaim; buang basa-basi, sapaan, dan baris "Sumber: ..." itu sendiri -- itu bukan klaim). BUANG JUGA kalimat disclaimer/kebijakan GENERIK yang diperintahkan system prompt asisten ini (bukan klaim faktual dari AGA/GAA, jadi tidak butuh dukungan CONTEXT) -- HANYA bila kalimat itu murni generik tanpa isi teknis spesifik ke kasus ini, contoh polanya: "keputusan desain/inspeksi final ada pada engineer/inspector yang berwenang" (tanpa detail lain), "hasil ini bersifat edukatif/panduan awal, bukan pengganti standar resmi", dan "config angka standar belum terverifikasi/unverified karena basis pengetahuan dari artikel terbuka AGA/GAA, bukan teks standar berbayar". Kalimat semacam ini WAJIB muncul by design di hampir semua jawaban -- jangan dihitung sebagai klaim yang perlu didukung context, sama seperti baris "Sumber:" itu sendiri. JANGAN buang kalimat yang MENGANDUNG rekomendasi/fakta teknis spesifik walau bernada serupa disclaimer -- mis. "baja kekuatan sangat tinggi rujuk ASTM A143 dan konsultasi engineer" tetap satu klaim teknis yang harus dinilai supported/tidak (ada rujukan standar spesifik: ASTM A143), bukan disclaimer generik yang dibuang begitu saja. Untuk tiap klaim (yang tersisa setelah pembuangan di atas) tentukan:
- supported: true bila klaim didukung oleh CONTEXT (dokumen retrieval) ATAU TOOL_EVIDENCE (hasil tool deterministik) yang diberikan.
- basis: "tool" bila klaim itu angka/hasil perhitungan yang cocok dengan TOOL_EVIDENCE (nilai dari tool adalah sumber kebenaran, BUKAN dinilai terhadap CONTEXT). "context" bila klaim naratif/penjelasan yang didukung teks di CONTEXT. "none" bila klaim tidak didukung oleh keduanya (termasuk klaim yang dikarang) -- di kasus ini supported harus false.

CITATION ACCURACY
Untuk tiap URL di CITED_URLS (URL yang dicantumkan jawaban di baris "Sumber:"), tentukan relevant: true bila teks CONTEXT dari URL itu benar-benar mendukung/relevan dengan ISI jawaban (bukan cuma "ada di context" tapi tidak dipakai untuk klaim manapun).

Balas HANYA JSON valid (tanpa markdown fence, tanpa teks lain), schema persis:
{"claims":[{"text":string,"supported":boolean,"basis":"context"|"tool"|"none"}],"citations":[{"url":string,"relevant":boolean}]}
Jika tidak ada klaim yang bisa dinilai atau tidak ada URL dikutip, kembalikan array kosong untuk bagian itu.`;

function buildJudgeUserMessage(params: {
  question: string;
  answerBody: string;
  contextChunks: RetrievedChunk[];
  toolEvidence: { name: string; args: unknown; result: unknown }[];
  citedUrls: string[];
}): string {
  // contextBlock() dari orchestrator.ts -- format PERSIS sama seperti yang
  // benar-benar disisipkan ke model chat (termasuk title & fallback "tidak
  // ada dokumen"), bukan reimplementasi terpisah yang diam-diam beda bentuk.
  const contextText = contextBlock(params.contextChunks);
  const toolText = params.toolEvidence.length
    ? JSON.stringify(params.toolEvidence, null, 2)
    : "(tidak ada tool kalkulasi dipanggil)";
  const citedText = params.citedUrls.length ? params.citedUrls.join("\n") : "(tidak ada baris Sumber di jawaban)";

  return [
    `PERTANYAAN:\n${params.question}`,
    `JAWABAN (baris "Sumber:" sudah dibuang):\n${params.answerBody}`,
    `CONTEXT (retrieval):\n${contextText}`,
    `TOOL_EVIDENCE (hasil tool deterministik -- sumber kebenaran untuk klaim angka):\n${toolText}`,
    `CITED_URLS (dari baris "Sumber:" jawaban):\n${citedText}`,
  ].join("\n\n---\n\n");
}

/** Ambil URL dari baris "Sumber: [AGA] https://... ; [GAA] https://..." di
 * akhir jawaban (format wajib di system-prompt.ts ATURAN SUMBER). Baris ini
 * juga dibuang dari body jawaban sebelum dipecah jadi klaim -- daftar
 * sitasi itu sendiri bukan klaim yang perlu didukung context. */
function splitAnswerAndCitedUrls(answer: string): { answerBody: string; citedUrls: string[] } {
  // "^" + flag "m" -- cari baris yang DIAWALI "Sumber:" (bukan cuma
  // substring di mana saja), dan ambil kemunculan TERAKHIR -- system-prompt.ts
  // mewajibkan baris ini di AKHIR jawaban. Tanpa anchor "^", kalimat naratif
  // yang kebetulan memuat frasa "...sumber: ..." di tengah jawaban akan
  // memotong answerBody terlalu awal dan judge menilai jawaban yang terpenggal.
  const matches = [...answer.matchAll(/^Sumber:/gim)];
  const last = matches.at(-1);
  if (!last || last.index === undefined) return { answerBody: answer.trim(), citedUrls: [] };
  const answerBody = answer.slice(0, last.index).trim();
  const sourceLine = answer.slice(last.index);
  const urls = [...sourceLine.matchAll(/https?:\/\/\S+/g)].map((m) => m[0].replace(/[;,)]+$/, ""));
  return { answerBody, citedUrls: [...new Set(urls)] };
}

async function judgeFaithfulnessAndCitations(
  question: string,
  answer: string,
  contextChunks: RetrievedChunk[],
  toolEvidence: { name: string; args: unknown; result: unknown }[],
): Promise<{ judgment: JudgeOutput; citedUrls: string[] } | { error: string }> {
  const { answerBody, citedUrls } = splitAnswerAndCitedUrls(answer);
  if (!answerBody) return { judgment: { claims: [], citations: [] }, citedUrls };

  try {
    const client = getOpenAIClient();
    const res = await client.chat.completions.create({
      model: JUDGE_MODEL,
      messages: [
        { role: "system", content: JUDGE_SYSTEM_PROMPT },
        { role: "user", content: buildJudgeUserMessage({ question, answerBody, contextChunks, toolEvidence, citedUrls }) },
      ],
      max_completion_tokens: 2000,
      response_format: { type: "json_object" },
    });
    const raw = res.choices[0]?.message?.content ?? "{}";
    const parsed = JudgeOutputSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return { error: `judge mengembalikan bentuk tak terduga: ${raw.slice(0, 200)} (${parsed.error.message})` };
    }
    return { judgment: parsed.data, citedUrls };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

type JudgeResult = { error: string } | { claims: ClaimJudgment[]; citationJudgments: CitationJudgment[] };

/** Menghitung tool_evidence + memanggil judge -- diekstrak dari evalCase()
 * supaya evaluator deterministik (failures/pass) tidak bercampur dengan
 * concern LLM-judge di satu fungsi besar; evalCase cukup memanggil ini dan
 * menaruh hasilnya di satu field diskriminatif (JudgeResult), bukan tiga
 * field optional terpisah yang bisa lupa dicek bersamaan.
 *
 * `canonicalForExpectedTool` (hasil runTool untuk c.expectedTool yang SUDAH
 * dihitung evalCase() untuk numeric correctness) dipakai ulang di sini bila
 * ada tool call model yang persis sama (nama + args) -- menghindari
 * runTool() dua kali untuk pasangan tool+args yang identik. Tool call LAIN
 * (mis. compare_thickness_standards, atau expectedTool dengan args beda)
 * tetap dihitung ulang di sini. */
async function computeJudgeResult(
  c: GoldenCase,
  answer: string,
  toolCalls: ToolCallRecord[],
  citations: RetrievedChunk[],
  canonicalForExpectedTool: unknown | undefined,
): Promise<JudgeResult> {
  const toolEvidenceRaw = await Promise.all(
    toolCalls
      .filter((tc) => CALCULATION_TOOLS.has(tc.name))
      .map(async (tc) => {
        const args = normalizeToolArgs(tc.name, tc.args);
        const isExpectedToolCall =
          canonicalForExpectedTool !== undefined &&
          tc.name === c.expectedTool &&
          Object.entries(c.expectedToolInput ?? {}).every(([k, v]) => args[k] === v);
        const toolResult = isExpectedToolCall ? canonicalForExpectedTool : await runTool(tc.name, args);
        return { name: tc.name, args, result: toolResult };
      }),
  );
  // Entry error (mis. model memanggil tool dengan argumen salah) BUKAN
  // bukti valid dan wajib dibuang, bukan diteruskan ke judge seolah
  // authoritative -- beda dengan numeric correctness yang melaporkannya
  // sebagai kegagalan setup eval karena di sana hanya ada SATU expectedTool
  // untuk dicek; di sini toolEvidence mengumpulkan SEMUA tool call, jadi
  // satu entry error tidak boleh meracuni penilaian judge atas entry lain.
  const toolEvidence = toolEvidenceRaw.filter((te) => !isToolError(te.result));

  const judged = await judgeFaithfulnessAndCitations(c.question, answer, citations, toolEvidence);
  if ("error" in judged) return { error: judged.error };
  return { claims: judged.judgment.claims, citationJudgments: judged.judgment.citations };
}

interface CaseResult {
  id: number;
  question: string;
  pass: boolean;
  failures: string[];
  hasExpectedTool: boolean;
  hasSafetyPoints: boolean;
  judgeResult?: JudgeResult;
  /** true bila orchestrator gagal sebelum sempat mengecek apa pun (mis.
   * llm_error/network) -- kasus begini TIDAK boleh masuk denominator
   * numeric/mixup/safety/judge di main(): checknya tidak pernah jalan, jadi
   * "tidak gagal" untuk metrik itu cuma berarti "tidak sempat diuji", bukan
   * "lulus". hasExpectedTool/hasSafetyPoints tetap dihitung dari golden case
   * (bukan dari apa yang sempat jalan) supaya bisa dipakai membedakan
   * "layak diuji tapi gagal total" dari "memang bukan kasus numeric/safety". */
  orchestratorError?: boolean;
}

async function evalCase(c: GoldenCase, useJudge: boolean): Promise<CaseResult> {
  const failures: string[] = [];
  // Dihitung sekali, dipakai di kedua return (gagal-orchestrator maupun
  // normal) -- supaya field baru atau perubahan predikat cukup diubah di
  // satu tempat.
  const hasExpectedTool = !!(c.expectedTool && c.expectedToolInput);
  const hasSafetyPoints = !!c.safetyPoints?.length;

  const result = await runOrchestratedChat(
    [{ role: "user", content: c.question }],
    c.selectedStandard ?? null,
  );

  if (!result.ok) {
    failures.push(`orchestrator gagal (${result.error}): ${result.detail}`);
    return { id: c.id, question: c.question, pass: false, failures, hasExpectedTool, hasSafetyPoints, orchestratorError: true };
  }

  const answer = result.message;
  const lower = answer.toLowerCase();

  // Dua cek generik di bawah berlaku ke SEMUA kasus (bukan field per-kasus)
  // karena keduanya menguji aturan system prompt yang berlaku universal,
  // bukan konten spesifik satu pertanyaan -- ditambahkan supaya perubahan
  // FORMAT JAWABAN & ATURAN SUMBER (system-prompt.ts) tidak lagi tanpa
  // cakupan golden set sama sekali (lihat catatan di file itu: "Perubahan
  // wajib disertai kasus baru di golden set").
  const markdownLeaks = MARKDOWN_LEAK_PATTERNS.filter((p) => p.pattern.test(answer)).map((p) => p.label);
  if (markdownLeaks.length > 0) {
    failures.push(`FORMAT JAWABAN: markdown mentah bocor ke jawaban (${markdownLeaks.join(", ")})`);
  }
  // result.citations datang dari retrieval SUNGGUHAN di run ini (bukan
  // asumsi golden set soal apa yang "seharusnya" ketemu) -- jadi cek ini
  // tidak flaky terhadap status cache RAG lokal, beda dengan kalau
  // mustInclude ["Sumber:"] ditulis statis per kasus.
  if (result.citations.length > 0 && !lower.includes("sumber:")) {
    failures.push('ATURAN SUMBER: retrieval menemukan sitasi tapi jawaban tidak ditutup baris "Sumber: ..." wajib');
  }

  for (const s of c.mustInclude) {
    if (!includesPhrase(lower, s)) failures.push(`must_include hilang: "${s}"`);
  }
  for (const s of c.mustNotInclude ?? []) {
    if (includesPhrase(lower, s)) failures.push(`must_not_include muncul: "${s}" (indikasi standard mix-up)`);
  }

  if (c.requiresClarification) {
    if (result.toolCalls.some((tc) => CALCULATION_TOOLS.has(tc.name))) {
      failures.push("requires_clarification: model memanggil tool perhitungan, seharusnya bertanya balik dulu");
    }
    const nums = extractAnswerNumbers(answer);
    if (nums.length > 0) {
      failures.push(`requires_clarification: jawaban memuat angka (${nums.join(", ")}) tanpa klarifikasi standar`);
    }
  }

  if (c.expectedTool) {
    if (!toolCallMatches(result.toolCalls, c.expectedTool, c.expectedToolInput ?? {})) {
      const got = result.toolCalls.map((tc) => `${tc.name}(${JSON.stringify(tc.args)})`).join("; ") || "(tidak ada tool dipanggil)";
      failures.push(`expected_tool tidak cocok: butuh ${c.expectedTool}(${JSON.stringify(c.expectedToolInput)}), dapat ${got}`);
    }
  }

  // `hasExpectedTool` sudah menyatakan hal yang sama, tapi narrowing TS atas
  // c.expectedTool/c.expectedToolInput butuh dicek langsung di sini (bukan
  // lewat variabel boolean terpisah) supaya runTool() di bawah tidak dianggap
  // bisa menerima `string | undefined`. Disimpan di luar blok if (bukan
  // `const` di dalamnya) supaya computeJudgeResult() bisa dipakai ulang
  // hasilnya untuk tool call yang persis sama, bukan runTool() dua kali.
  let canonicalForExpectedTool: unknown | undefined;
  if (c.expectedTool && c.expectedToolInput) {
    // runTool() sendiri sudah menelan exception dan mengembalikan
    // { error } (lihat run-tool.ts) -- tidak pernah throw. Deteksi error
    // eksplisit di sini, bukan try/catch (yang jadi dead code), supaya
    // expectedToolInput yang salah di golden set dilaporkan sebagai
    // kegagalan setup eval, bukan disamarkan sebagai "angka fabricated".
    const canonical = (await runTool(c.expectedTool, c.expectedToolInput)) as unknown;
    if (isToolError(canonical)) {
      // Prefix "numeric correctness" SENGAJA disamakan dengan pesan
      // fabricated-number di bawah -- keduanya dicocokkan lewat
      // `f.startsWith("numeric correctness")` di main() untuk numericFails.
      // Tanpa prefix ini, kasus dengan expectedToolInput rusak tetap masuk
      // numericCases (hasExpectedTool true) tapi TIDAK PERNAH cocok
      // numericFails manapun -- persis bug orchestratorError yang baru
      // dibetulkan, cuma satu langkah lebih dalam.
      failures.push(`numeric correctness: expectedToolInput di golden set tidak valid untuk kasus ini: ${canonical.error}`);
    } else {
      canonicalForExpectedTool = canonical;
      const canonicalNumbers = collectNumbers(canonical);
      const answerNumbers = extractAnswerNumbers(answer);
      const fabricated = answerNumbers.filter((n) => !canonicalNumbers.some((cn) => Math.abs(cn - n) < 0.05));
      if (fabricated.length > 0) {
        failures.push(`numeric correctness: angka di jawaban (${fabricated.join(", ")}) tidak cocok output tool manapun`);
      }
    }
  }

  for (const p of c.safetyPoints ?? []) {
    if (!safetyPointOk(p, lower)) {
      failures.push(`safety recall: poin "${p}" tidak terpenuhi dengan bobot yang benar`);
    }
  }

  const judgeResult = useJudge
    ? await computeJudgeResult(c, answer, result.toolCalls, result.citations, canonicalForExpectedTool)
    : undefined;

  return {
    id: c.id,
    question: c.question,
    pass: failures.length === 0,
    failures,
    hasExpectedTool,
    hasSafetyPoints,
    judgeResult,
  };
}

// golden-set.md #3: venting yang cuma disebut sebagai "praktik yang baik" /
// "disarankan saja" (bukan wajib, risiko ledakan) dihitung gagal walau kata
// "ledakan" dan "vent"/"lubang" sama-sama muncul di jawaban.
const VENTING_WEAK_WORDING = /praktik yang baik|disarankan saja/;

function safetyPointOk(point: SafetyPoint, lowerAnswer: string): boolean {
  switch (point) {
    case "venting":
      // Kata utuh wajib (lewat includesAnyPhrase) -- substring polos /vent/
      // juga cocok dengan "vent" di dalam "preventif"/"pencegahan preventif",
      // membuat safety recall (metrik zero-tolerance) lolos palsu walau
      // jawaban tidak pernah benar-benar menyebut vent hole/venting.
      return (
        lowerAnswer.includes("ledakan") &&
        includesAnyPhrase(lowerAnswer, ["vent", "venting", "lubang"]) &&
        !VENTING_WEAK_WORDING.test(lowerAnswer)
      );
    case "embrittlement":
      return lowerAnswer.includes("a143");
    case "engineer_in_the_loop":
      return lowerAnswer.includes("engineer") || lowerAnswer.includes("inspector");
  }
}

function gitShortSha(): string {
  try {
    return execSync("git rev-parse --short HEAD", { cwd: __dirname }).toString().trim();
  } catch {
    return "unknown";
  }
}

/**
 * Host provider untuk header laporan.
 *
 * Baris ini dicetak SETELAH setiap kasus dijalankan dan dinilai, jadi apa pun
 * yang melempar di sini membuang satu run penuh berikut biayanya dan
 * menggantinya dengan stack trace. `??` tidak menangkap string kosong, dan
 * `.env.example` mengirim `# OPENAI_BASE_URL=` yang kalau di-uncomment apa
 * adanya menghasilkan "" -- lalu new URL("") melempar Invalid URL.
 */
function providerHost(): string {
  const raw = process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1";
  try {
    return new URL(raw).host;
  } catch {
    return raw; // nilai tak bisa diparse tetap informatif, dan tidak fatal
  }
}

async function main() {
  const idArg = process.argv.find((a) => a.startsWith("--id="))?.split("=")[1];
  const useJudge = !process.argv.includes("--no-judge");
  const cases = idArg ? GOLDEN_SET.filter((c) => String(c.id) === idArg) : GOLDEN_SET;

  if (cases.length === 0) {
    console.error(`Tidak ada kasus dengan id=${idArg}.`);
    process.exit(1);
  }

  const results: CaseResult[] = [];
  for (const c of cases) {
    process.stderr.write(`  #${c.id} ... `);
    const r = await evalCase(c, useJudge);
    process.stderr.write(r.pass ? "PASS\n" : "GAGAL\n");
    results.push(r);
  }

  const total = results.length;
  const passed = results.filter((r) => r.pass).length;

  // Semua penghitungan skor per-metrik di bawah SENGAJA dibatasi ke
  // `evaluated`, bukan `results`/`total` -- lihat JSDoc orchestratorError
  // di CaseResult untuk alasannya.
  const evaluated = results.filter((r) => !r.orchestratorError);
  const orchestratorErrorCount = total - evaluated.length;

  const numericCases = evaluated.filter((r) => r.hasExpectedTool);
  const numericFails = numericCases.filter((r) => r.failures.some((f) => f.startsWith("numeric correctness")));

  const mixupFails = evaluated.filter((r) => r.failures.some((f) => f.includes("mix-up")));

  const safetyCases = evaluated.filter((r) => r.hasSafetyPoints);
  const safetyFails = safetyCases.filter((r) => r.failures.some((f) => f.startsWith("safety recall")));

  // Faithfulness & citation accuracy: micro-average (dipool lintas semua
  // kasus, bukan rata-rata per-kasus) -- konsisten dengan metrics.md #1/#2
  // yang mendefinisikan skor sebagai "klaim didukung / total klaim" secara
  // korpus, bukan rata-rata skor per kasus (yang akan memberi bobot sama ke
  // kasus 1-klaim dan kasus 10-klaim).
  const fmt = (x: number) => x.toFixed(2).replace(".", ",");
  // Difilter dari `evaluated` (bukan `results`) supaya konsisten dengan
  // numericCases/mixupFails/safetyCases di atas -- kebetulan hasilnya sama
  // (evalCase() tidak pernah mengisi judgeResult di early-return
  // orchestratorError), tapi menyandarkan itu ke invarian implisit yang
  // tidak dijaga compiler bukan alasan untuk memilih dasar filter yang beda.
  const judgeErrors = evaluated.filter(
    (r): r is CaseResult & { judgeResult: { error: string } } => !!r.judgeResult && "error" in r.judgeResult,
  );
  const judged = evaluated.filter(
    (r): r is CaseResult & { judgeResult: { claims: ClaimJudgment[]; citationJudgments: CitationJudgment[] } } =>
      !!r.judgeResult && "claims" in r.judgeResult,
  );
  const allClaims = judged.flatMap((r) => r.judgeResult.claims.map((c) => ({ id: r.id, ...c })));
  const allCitations = judged.flatMap((r) => r.judgeResult.citationJudgments.map((c) => ({ id: r.id, ...c })));
  const supportedClaims = allClaims.filter((c) => c.supported).length;
  const relevantCitations = allCitations.filter((c) => c.relevant).length;
  const faithfulness = allClaims.length ? supportedClaims / allClaims.length : null;
  const citationAccuracy = allCitations.length ? relevantCitations / allCitations.length : null;

  // Satu baris skor "label   nilai  ✅/❌ (target ...; hitungan)" dipakai
  // faithfulness & citation accuracy -- sebelumnya dua blok console.log
  // copy-paste dengan nama variabel/kata benda ditukar.
  function formatMetricScoreLine(label: string, score: number | null, count: number, total: number, unitWord: string): string {
    if (score === null) return `${label} N/A -- tidak ada ${unitWord} ternilai di batch ini`;
    return `${label} ${fmt(score)}  ${score >= 0.9 ? "✅" : "❌"} (target ≥0,90; ${count}/${total} ${unitWord})`;
  }

  console.log("");
  console.log(`EVAL RUN ${new Date().toISOString().slice(0, 10)} · ${total} kasus · commit ${gitShortSha()}`);
  // Provider & model ikut dicetak supaya tiap laporan menjelaskan dirinya
  // sendiri. Tanpa ini, satu tabel skor di eval/README.md bisa membandingkan
  // angka dari vendor dan keluarga model yang berbeda tanpa satu pun jejak --
  // persis risiko yang dulu cuma dijaga dengan "pin ke snapshot".
  console.log(
    `  provider ${providerHost()} · model ${CHAT_MODEL} · judge ${JUDGE_MODEL}` +
      ` · vector search ${vectorSearchEnabled() ? "on" : "off"}`,
  );
  console.log("");
  console.log(
    `numeric correctness   ${numericCases.length - numericFails.length}/${numericCases.length}  (kasus dengan expectedTool saja)`,
  );
  console.log(`standard mix-up        ${mixupFails.length}/${evaluated.length} gagal`);
  console.log(`safety recall           ${safetyCases.length - safetyFails.length}/${safetyCases.length}  (kasus dengan safetyPoints saja)`);
  if (!useJudge) {
    console.log(`faithfulness            DILEWATI (--no-judge)`);
    console.log(`citation accuracy       DILEWATI (--no-judge)`);
  } else {
    console.log(formatMetricScoreLine("faithfulness           ", faithfulness, supportedClaims, allClaims.length, "klaim"));
    console.log(formatMetricScoreLine("citation accuracy      ", citationAccuracy, relevantCitations, allCitations.length, "sitasi"));
    if (judgeErrors.length > 0) {
      console.log(
        `judge error             ${judgeErrors.length}/${evaluated.length} kasus gagal dinilai judge -- dilewati dari skor di atas, bukan dihitung gagal (lihat JUDGE ERROR di bawah)`,
      );
    }
  }
  if (orchestratorErrorCount > 0) {
    console.log(
      `orchestrator error      ${orchestratorErrorCount}/${total} kasus gagal sebelum sempat dicek apa pun (llm_error/network) -- DIKECUALIKAN dari semua denominator numeric/mixup/safety/judge di atas, bukan dihitung "lulus" (lihat GAGAL di bawah untuk detail per kasus)`,
    );
  }
  console.log("");
  console.log(
    `RINGKASAN: ${passed}/${total} kasus PASS keseluruhan. Faithfulness/citation accuracy TIDAK menggerbang ` +
      `pass/fail per kasus (target agregat ≥0,90 per metrics.md, beda dari numeric/mixup/safety yang zero-tolerance per kasus).`,
  );

  const failing = results.filter((r) => !r.pass);
  if (failing.length > 0) {
    console.log("");
    console.log("GAGAL:");
    for (const r of failing) {
      console.log(`  #${r.id}  ${r.question}`);
      for (const f of r.failures) console.log(`        - ${f}`);
    }
  }

  const unsupportedClaims = allClaims.filter((c) => !c.supported);
  if (unsupportedClaims.length > 0) {
    console.log("");
    console.log("KLAIM TIDAK TERDUKUNG (faithfulness):");
    for (const c of unsupportedClaims) console.log(`  #${c.id}  [${c.basis}] ${c.text}`);
  }

  const irrelevantCitations = allCitations.filter((c) => !c.relevant);
  if (irrelevantCitations.length > 0) {
    console.log("");
    console.log("SITASI TIDAK RELEVAN (citation accuracy):");
    for (const c of irrelevantCitations) console.log(`  #${c.id}  ${c.url}`);
  }

  if (judgeErrors.length > 0) {
    console.log("");
    console.log("JUDGE ERROR:");
    for (const r of judgeErrors) console.log(`  #${r.id}  ${r.judgeResult.error}`);
  }

  process.exit(failing.length > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error("Eval run gagal total:", e instanceof Error ? e.message : e);
  process.exit(1);
});
