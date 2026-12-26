import OpenAI from "openai";
import { readIntEnv } from "../env";

let client: OpenAI | null = null;

/** Lazy singleton -- konstruksi OpenAI() di module scope akan melempar saat
 * build/test time bila OPENAI_API_KEY belum ada di env (mis. CI, vitest).
 */
export function getOpenAIClient(): OpenAI {
  if (!client) client = new OpenAI();
  return client;
}

export const CHAT_MODEL = process.env.OPENAI_MODEL || "gpt-5.5";
export const EMBEDDING_MODEL = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-large";
// readIntEnv, bukan `Number(x) || 1024`: dimensi yang salah ketik akan
// diam-diam jadi 1024 dan baru ketahuan sebagai hasil retrieval yang aneh,
// bukan sebagai error. render.yaml menyetel var ini di build & runtime, dan
// ketidakcocokan antara keduanya adalah mode gagal yang nyata.
export const EMBEDDING_DIM = readIntEnv("OPENAI_EMBEDDING_DIM", 1024, { min: 1 });
