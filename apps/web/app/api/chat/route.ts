import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { runOrchestratedChat } from "@/lib/llm/orchestrator";
import { enforceChatRateLimit } from "@/lib/rate-limit";

const ChatRequest = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1),
      }),
    )
    .min(1),
  selectedStandard: z.enum(["ASTM_A123", "ISO1461", "ASNZS4680"]).nullable().optional(),
});

export async function POST(request: Request) {
  // Sebelum request.json(): pemanggil yang kena limit tidak boleh bisa
  // memaksa server mem-parse body.
  const limited = enforceChatRateLimit(request);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  let input: z.infer<typeof ChatRequest>;
  try {
    input = ChatRequest.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: "invalid_input", detail: err.issues }, { status: 400 });
    }
    throw err;
  }

  const result = await runOrchestratedChat(input.messages, input.selectedStandard ?? null);

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, detail: result.detail, citations: result.citations, confidence: result.confidence },
      { status: 502 },
    );
  }

  return NextResponse.json({
    message: result.message,
    citations: result.citations,
    confidence: result.confidence,
  });
}
