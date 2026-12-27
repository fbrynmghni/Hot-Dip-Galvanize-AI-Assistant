"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PixelSelect, type PixelOption } from "../components/pixel-select";
import { Robot } from "../components/robot";
import { formatErrorDetail } from "@/lib/format-error-detail";
import { renderChatContent } from "@/lib/format-chat-content";

type Role = "user" | "assistant";
type SelectedStandard = "ASTM_A123" | "ISO1461" | "ASNZS4680" | "";

interface Citation {
  source: "AGA" | "GAA";
  url: string;
  title: string;
  section: string;
  standard_family: "ASTM" | "ISO/ASNZS" | "general";
}

interface ChatMessage {
  role: Role;
  content: string;
  citations?: Citation[];
  confidence?: "ok" | "low" | "no_context";
  error?: string;
}

const STANDARD_LABELS: Record<Exclude<SelectedStandard, "">, string> = {
  ASTM_A123: "ASTM A123",
  ISO1461: "ISO 1461",
  ASNZS4680: "AS/NZS 4680",
};

const STANDARD_OPTIONS: PixelOption<SelectedStandard>[] = [
  { value: "", label: "Belum dipilih" },
  { value: "ASTM_A123", label: STANDARD_LABELS.ASTM_A123 },
  { value: "ISO1461", label: STANDARD_LABELS.ISO1461 },
  { value: "ASNZS4680", label: STANDARD_LABELS.ASNZS4680 },
];

const TEXTAREA_MAX_HEIGHT_PX = 200;

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [selectedStandard, setSelectedStandard] = useState<SelectedStandard>("");
  const [loading, setLoading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Textarea tumbuh ke bawah mengikuti isi (bukan scroll horizontal seperti
  // <input> satu baris) -- di-cap TEXTAREA_MAX_HEIGHT_PX lalu scroll vertikal
  // supaya input yang sangat panjang tidak mendorong tombol Kirim keluar layar.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, TEXTAREA_MAX_HEIGHT_PX)}px`;
  }, [input]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages
            .filter((m) => !m.error)
            .map((m) => ({ role: m.role, content: m.content })),
          selectedStandard: selectedStandard || null,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "",
            error:
              formatErrorDetail(data.detail) ??
              (typeof data.error === "string" ? data.error : undefined) ??
              "Terjadi kesalahan.",
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.message ?? "",
          citations: data.citations ?? [],
          confidence: data.confidence,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "", error: "Tidak bisa menghubungi server." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10 sm:px-10">
      <p className="stamp-label mb-2">RAG · CHAT</p>
      <h1
        className="mb-2 pixel-title text-4xl leading-none text-steel-100"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Chat
      </h1>
      <p className="mb-6 text-sm text-steel-300">
        Tanya jawab hot dip galvanizing. Angka selalu dihitung tool, bukan ditebak model.
      </p>

      <p className="stamp-label mb-1.5">Standar (opsional)</p>
      <PixelSelect
        label="Standar (opsional)"
        className="mb-6"
        value={selectedStandard}
        options={STANDARD_OPTIONS}
        onChange={setSelectedStandard}
      />

      <div className="mb-4 flex flex-1 flex-col gap-5">
        {messages.length === 0 && (
          <div className="flex items-start gap-3">
            <Robot />
            <p className="pixel-window p-4 text-sm text-steel-300">
              Contoh: &quot;Plate 10mm menurut ASTM A123 gradenya berapa?&quot;
            </p>
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex max-w-[92%] items-start gap-3 ${m.role === "user" ? "self-end" : "self-start"}`}
          >
            {m.role === "assistant" && <Robot />}
            <div
              className={`pixel-window min-w-0 whitespace-pre-wrap break-words px-4 py-3 text-sm text-steel-100 ${
                m.role === "user" ? "bg-panel-raised" : ""
              }`}
            >
              {m.error ? (
                <span className="text-kettle-red-bright">{m.error}</span>
              ) : (
                <>
                  {m.role === "assistant" ? (
                    <div className="text-justify">
                      <AssistantContent content={m.content} />
                    </div>
                  ) : (
                    m.content
                  )}
                  {m.confidence && m.confidence !== "ok" && (
                    <div className="mt-2 text-xs text-hazard-yellow">
                      {m.confidence === "no_context"
                        ? "⚠ Informasi terbatas — knowledge base tidak menemukan dokumen relevan."
                        : "⚠ Informasi terbatas — hasil retrieval kurang meyakinkan."}
                    </div>
                  )}
                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-3 flex flex-col gap-1.5 border-t border-panel-border pt-2">
                      {m.citations.map((c, j) => (
                        <a
                          key={j}
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-zinc-blue-bright hover:underline"
                        >
                          [{c.source}] {c.title}
                          {c.standard_family !== "general" && (
                            <span className="text-steel-400"> · {c.standard_family}</span>
                          )}
                        </a>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-3">
            <Robot />
            <span className="pixel-ui text-steel-300">Memproses…</span>
            <div className="pixel-loading" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          className="flex-1 resize-none overflow-y-auto border-2 border-steel-600 bg-ink px-3 py-2.5 text-base text-steel-100 placeholder:text-steel-400"
          rows={1}
          value={input}
          placeholder="Tulis pertanyaan…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          disabled={loading}
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          className="btn-forge px-5 py-2 disabled:opacity-40"
        >
          Kirim
        </button>
      </div>
      <p className="stamp-label mt-2 hidden sm:block">Enter untuk kirim, Shift+Enter untuk baris baru</p>
      {selectedStandard && (
        <p className="stamp-label mt-2">
          Standar terpilih: {STANDARD_LABELS[selectedStandard]}
        </p>
      )}
    </main>
  );
}

function AssistantContent({ content }: { content: string }) {
  const rendered = useMemo(() => renderChatContent(content), [content]);
  return <>{rendered}</>;
}
