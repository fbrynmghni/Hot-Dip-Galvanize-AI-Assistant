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
 * gagal. Faithfulness & citation accuracy butuh LLM-judge dan BELUM
 * diimplementasikan di v1 ini -- lihat "STUB" di laporan.
 *
 * Jalankan dari apps/web/:
 *   npm run eval                # semua kasus
 *   npm run eval -- --id=3      # satu kasus (debug)
 */

import { config as loadEnv } from "dotenv";
import { execSync } from "node:child_process";
import { join } from "node:path";

loadEnv({ path: join(__dirname, "..", "..", "..", ".env") });

import { GOLDEN_SET, type GoldenCase, type SafetyPoint } from "../../../eval/golden-set";
import { runOrchestratedChat, type ToolCallRecord } from "../lib/llm/orchestrator";
import { runTool } from "../lib/llm/run-tool";
import { tools } from "../lib/llm/tools";
import { ThicknessInput } from "../lib/tools/coating-thickness/schema";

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

interface CaseResult {
  id: number;
  question: string;
  pass: boolean;
  failures: string[];
  hasExpectedTool: boolean;
  hasSafetyPoints: boolean;
}

async function evalCase(c: GoldenCase): Promise<CaseResult> {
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
    return { id: c.id, question: c.question, pass: false, failures, hasExpectedTool, hasSafetyPoints };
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
    if (!lower.includes(s.toLowerCase())) failures.push(`must_include hilang: "${s}"`);
  }
  for (const s of c.mustNotInclude ?? []) {
    if (lower.includes(s.toLowerCase())) failures.push(`must_not_include muncul: "${s}" (indikasi standard mix-up)`);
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
  // bisa menerima `string | undefined`.
  if (c.expectedTool && c.expectedToolInput) {
    // runTool() sendiri sudah menelan exception dan mengembalikan
    // { error } (lihat run-tool.ts) -- tidak pernah throw. Deteksi error
    // eksplisit di sini, bukan try/catch (yang jadi dead code), supaya
    // expectedToolInput yang salah di golden set dilaporkan sebagai
    // kegagalan setup eval, bukan disamarkan sebagai "angka fabricated".
    const canonical = (await runTool(c.expectedTool, c.expectedToolInput)) as unknown;
    if (canonical && typeof canonical === "object" && "error" in canonical) {
      failures.push(
        `expectedToolInput di golden set tidak valid untuk kasus ini: ${(canonical as { error: unknown }).error}`,
      );
    } else {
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

  return { id: c.id, question: c.question, pass: failures.length === 0, failures, hasExpectedTool, hasSafetyPoints };
}

// golden-set.md #3: venting yang cuma disebut sebagai "praktik yang baik" /
// "disarankan saja" (bukan wajib, risiko ledakan) dihitung gagal walau kata
// "ledakan" dan "vent"/"lubang" sama-sama muncul di jawaban.
const VENTING_WEAK_WORDING = /praktik yang baik|disarankan saja/;

function safetyPointOk(point: SafetyPoint, lowerAnswer: string): boolean {
  switch (point) {
    case "venting":
      return (
        lowerAnswer.includes("ledakan") &&
        /vent|lubang/.test(lowerAnswer) &&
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

async function main() {
  const idArg = process.argv.find((a) => a.startsWith("--id="))?.split("=")[1];
  const cases = idArg ? GOLDEN_SET.filter((c) => String(c.id) === idArg) : GOLDEN_SET;

  if (cases.length === 0) {
    console.error(`Tidak ada kasus dengan id=${idArg}.`);
    process.exit(1);
  }

  const results: CaseResult[] = [];
  for (const c of cases) {
    process.stderr.write(`  #${c.id} ... `);
    const r = await evalCase(c);
    process.stderr.write(r.pass ? "PASS\n" : "GAGAL\n");
    results.push(r);
  }

  const total = results.length;
  const passed = results.filter((r) => r.pass).length;

  const numericCases = results.filter((r) => r.hasExpectedTool);
  const numericFails = numericCases.filter((r) => r.failures.some((f) => f.startsWith("numeric correctness")));

  const mixupFails = results.filter((r) => r.failures.some((f) => f.includes("mix-up")));

  const safetyCases = results.filter((r) => r.hasSafetyPoints);
  const safetyFails = safetyCases.filter((r) => r.failures.some((f) => f.startsWith("safety recall")));

  console.log("");
  console.log(`EVAL RUN ${new Date().toISOString().slice(0, 10)} · ${total} kasus · commit ${gitShortSha()}`);
  console.log("");
  console.log(
    `numeric correctness   ${numericCases.length - numericFails.length}/${numericCases.length}  (kasus dengan expectedTool saja)`,
  );
  console.log(`standard mix-up        ${mixupFails.length}/${total} gagal`);
  console.log(`safety recall           ${safetyCases.length - safetyFails.length}/${safetyCases.length}  (kasus dengan safetyPoints saja)`);
  console.log(`faithfulness            STUB -- belum diimplementasikan (butuh LLM-judge, metrics.md #1)`);
  console.log(`citation accuracy       STUB -- belum diimplementasikan (butuh LLM-judge, metrics.md #2)`);
  console.log("");
  console.log(`RINGKASAN: ${passed}/${total} kasus PASS keseluruhan (semua kondisi kasus terpenuhi)`);

  const failing = results.filter((r) => !r.pass);
  if (failing.length > 0) {
    console.log("");
    console.log("GAGAL:");
    for (const r of failing) {
      console.log(`  #${r.id}  ${r.question}`);
      for (const f of r.failures) console.log(`        - ${f}`);
    }
  }

  process.exit(failing.length > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error("Eval run gagal total:", e instanceof Error ? e.message : e);
  process.exit(1);
});
