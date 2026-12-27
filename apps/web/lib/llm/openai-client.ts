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
// Dibaca saat import. Aman karena .env sudah dimuat lebih dulu di SEMUA entry
// point: Next memuatnya sebelum modul dievaluasi, dan kedua script CLI memakai
// `tsx --env-file-if-exists` di package.json -- bukan panggilan dotenv di dalam
// file, yang dulu berjalan SETELAH blok import yang di-hoist dan membuat
// nilai-nilai ini (termasuk CHAT_MODEL) diam-diam jatuh ke env shell.
export const EMBEDDING_MODEL = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-large";

// readIntEnv, bukan `Number(x) || 1024`: dimensi yang salah ketik akan
// diam-diam jadi 1024 dan baru ketahuan sebagai hasil retrieval yang aneh.
// Dimensi saat chunk di-embed dan saat query di-embed harus identik; beda
// sedikit saja membuat cosineSimilarity membandingkan vektor berbeda panjang
// dan mengembalikan 0 untuk setiap chunk.
export const EMBEDDING_DIM = readIntEnv("OPENAI_EMBEDDING_DIM", 1024, { min: 1 });
