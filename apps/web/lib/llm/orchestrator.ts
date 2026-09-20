/**
 * Inti orchestrator RAG + tool calling, diekstrak dari app/api/chat/route.ts
 * supaya bisa dipanggil langsung (tanpa HTTP round-trip) oleh script eval
 * (lihat eval/README.md dan skill hdg-answer-eval) -- eval butuh urutan
 * tool_calls yang benar-benar terjadi (nama + argumen), bukan cuma teks
 * jawaban akhir, untuk memverifikasi `expected_tool`/`expected_tool_input`.
 * route.ts tetap satu-satunya tempat yang tahu soal HTTP (status code, Zod
 * parsing body request) -- fungsi ini murni orkestrasi.
 */

import type OpenAI from "openai";
import { getOpenAIClient, CHAT_MODEL } from "./openai-client";
import { buildSystemPrompt, type SelectedStandard } from "./system-prompt";
import { tools } from "./tools";
import { runTool } from "./run-tool";
import { retrieve, dedupeChunks, type RetrievedChunk, type RetrieveResult } from "../rag/retrieve";

export interface OrchestratorMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ToolCallRecord {
  name: string;
  args: unknown;
}

export interface OrchestratorSuccess {
  ok: true;
  message: string;
  citations: RetrievedChunk[];
  confidence: RetrieveResult["confidence"];
  toolCalls: ToolCallRecord[];
}

export interface OrchestratorFailure {
  ok: false;
  error: "truncated" | "tool_loop_exceeded" | "llm_error";
  detail: string;
  citations: RetrievedChunk[];
  confidence: RetrieveResult["confidence"];
  toolCalls: ToolCallRecord[];
}

export type OrchestratorResult = OrchestratorSuccess | OrchestratorFailure;

const MAX_TOOL_STEPS = 5;
const MAX_COMPLETION_TOKENS = 2000; // gpt-5.5 reasoning model -- reasoning tokens ikut kuota ini
const CONFIDENCE_RANK: Record<RetrieveResult["confidence"], number> = { ok: 2, low: 1, no_context: 0 };

// Exported supaya konsumen lain (mis. eval runner's LLM-judge) bisa
// menampilkan chunk retrieval ke model dengan format PERSIS sama seperti
// yang benar-benar dilihat model chat -- bukan reimplementasi terpisah yang
// diam-diam berbeda (tanpa title, tanpa fallback "tidak ada dokumen").
export function contextBlock(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) {
    return "<context>\n(Tidak ada dokumen relevan ditemukan di knowledge base.)\n</context>";
  }
  const body = chunks
    .map((c) => `[${c.source}] ${c.title} — ${c.url}\n${c.text}`)
    .join("\n\n---\n\n");
  return `<context>\n${body}\n</context>`;
}

/** Ambil konfidensi tertinggi di antara semua panggilan retrieval di satu
 * step -- deterministik terhadap urutan penyelesaian Promise.all, tidak
 * bergantung siapa selesai duluan.
 */
function bestConfidence(a: RetrieveResult["confidence"], b: RetrieveResult["confidence"]) {
  return CONFIDENCE_RANK[a] >= CONFIDENCE_RANK[b] ? a : b;
}

export async function runOrchestratedChat(
  messages: OrchestratorMessage[],
  selectedStandard: SelectedStandard,
): Promise<OrchestratorResult> {
  const systemPrompt = buildSystemPrompt(selectedStandard);

  // Satu scan mundur untuk dapat isi DAN indeksnya sekaligus -- `convo` di
  // bawah adalah map 1:1 dari `messages` (urutan & panjang sama), jadi
  // indeks yang sama berlaku untuk keduanya. Menghindari scan mundur kedua
  // (dulu: `convo.map(m => m.role).lastIndexOf("user")`) yang mengalokasi
  // array perantara lagi cuma untuk mencari ulang indeks yang sama.
  let lastUserIndex = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") {
      lastUserIndex = i;
      break;
    }
  }
  const lastUserMessage = lastUserIndex !== -1 ? messages[lastUserIndex] : undefined;

  let citations: RetrievedChunk[] = [];
  let confidence: RetrieveResult["confidence"] = "no_context";
  const toolCalls: ToolCallRecord[] = [];

  const convo: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  // Retrieval eager untuk pesan terakhir dan seluruh loop tool ada di satu
  // try/catch yang sama -- retrieve() dan tiap panggilan tool sudah defensif
  // sendiri (lihat catatan di masing-masing), tapi rute pemanggil (route.ts)
  // tidak membungkus runOrchestratedChat() dengan try/catch-nya sendiri.
  // Tanpa ini, lemparan tak terduga dari retrieve() akan lolos sebagai 500
  // Next.js mentah alih-alih kontrak { ok:false, error, detail } yang
  // konsisten (CLAUDE.md aturan #11: nyatakan konteks tidak cukup, jangan
  // biarkan gagal diam-diam/tak terstruktur).
  try {
    // Retrieval eager untuk pesan terakhir -- disisipkan sebagai bagian pesan
    // user (bukan system prompt), dibungkus <context>. Teks di dalamnya
    // berasal dari halaman web dan diperlakukan sebagai DATA, bukan instruksi
    // (lihat hdg-chat-guardrails aturan #6 dan orchestrator.md).
    if (lastUserMessage) {
      const standardFilter =
        selectedStandard === "ASTM_A123"
          ? "ASTM"
          : selectedStandard === "ISO1461" || selectedStandard === "ASNZS4680"
            ? "ISO/ASNZS"
            : undefined;
      const result = await retrieve(lastUserMessage.content, { standard: standardFilter });
      confidence = result.confidence;
      citations.push(...result.chunks);

      convo[lastUserIndex] = {
        role: "user",
        content: `${lastUserMessage.content}\n\n${contextBlock(result.chunks)}`,
      };
    }

    const client = getOpenAIClient();
    const allMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...convo,
    ];

    for (let step = 0; step < MAX_TOOL_STEPS; step++) {
      const res = await client.chat.completions.create({
        model: CHAT_MODEL,
        messages: allMessages,
        tools,
        max_completion_tokens: MAX_COMPLETION_TOKENS,
      });

      const choice = res.choices[0];
      const message = choice.message;

      if (!message.tool_calls || message.tool_calls.length === 0) {
        citations = dedupeChunks(citations);
        if (choice.finish_reason === "length" && !message.content) {
          return {
            ok: false,
            error: "truncated",
            detail: "Model kehabisan token (reasoning + output) sebelum sempat menjawab.",
            citations,
            confidence,
            toolCalls,
          };
        }
        return { ok: true, message: message.content ?? "", citations, confidence, toolCalls };
      }

      allMessages.push(message);

      // Promise.all tidak boleh memutasi `confidence`/`citations` langsung di
      // dalam callback -- urutan penyelesaian network call bukan urutan
      // array, jadi hasilnya jadi tidak deterministik. Kumpulkan dulu, gabung
      // sesudah semua selesai.
      const toolCallResults = await Promise.all(
        message.tool_calls.map(async (call) => {
          if (call.type !== "function") {
            return {
              message: {
                tool_call_id: call.id,
                role: "tool" as const,
                content: JSON.stringify({ error: "unsupported_tool_call_type" }),
              },
              retrieval: null as RetrieveResult | null,
              record: null as ToolCallRecord | null,
            };
          }
          let parsedArgs: unknown = {};
          try {
            parsedArgs = JSON.parse(call.function.arguments);
          } catch {
            return {
              message: {
                tool_call_id: call.id,
                role: "tool" as const,
                content: JSON.stringify({ error: "Argumen tool bukan JSON valid." }),
              },
              retrieval: null as RetrieveResult | null,
              record: null as ToolCallRecord | null,
            };
          }
          const result = await runTool(call.function.name, parsedArgs);
          const isSearch =
            call.function.name === "search_knowledge" &&
            result !== null &&
            typeof result === "object" &&
            "chunks" in result;

          // search_knowledge mengembalikan hasil crawl AGA -- dibungkus
          // <context> di sini juga, sama seperti retrieval eager, supaya
          // model tetap memperlakukannya sebagai data yang bisa berisi
          // kalimat menyerupai instruksi, bukan instruksi sungguhan
          // (aturan #6/#10). Hanya `context` (teks terbungkus) yang dikirim
          // sebagai isi chunk -- field `text` mentah tiap chunk SENGAJA
          // dibuang dari sini (bukan cuma di-spread apa adanya) supaya teks
          // hasil crawl yang sama tidak terkirim dua kali, sekali dibungkus
          // dan sekali tidak, yang melemahkan karantina aturan #10.
          const retrieval = isSearch ? (result as RetrieveResult) : null;
          const content = retrieval
            ? JSON.stringify({
                confidence: retrieval.confidence,
                chunks: retrieval.chunks.map(({ source, url, title, section, standard_family, content_hash }) => ({
                  source,
                  url,
                  title,
                  section,
                  standard_family,
                  content_hash,
                })),
                context: contextBlock(retrieval.chunks),
              })
            : JSON.stringify(result);

          return {
            message: { tool_call_id: call.id, role: "tool" as const, content },
            retrieval,
            record: { name: call.function.name, args: parsedArgs } as ToolCallRecord,
          };
        }),
      );

      for (const { retrieval, record } of toolCallResults) {
        if (retrieval) {
          citations.push(...retrieval.chunks);
          confidence = bestConfidence(confidence, retrieval.confidence);
        }
        if (record) toolCalls.push(record);
      }

      allMessages.push(...toolCallResults.map((r) => r.message));
    }

    return {
      ok: false,
      error: "tool_loop_exceeded",
      detail: `Model masih memanggil tool setelah ${MAX_TOOL_STEPS} langkah -- dihentikan untuk mencegah loop tak berujung.`,
      citations: dedupeChunks(citations),
      confidence,
      toolCalls,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "OpenAI API error";
    return { ok: false, error: "llm_error", detail: message, citations: dedupeChunks(citations), confidence, toolCalls };
  }
}
