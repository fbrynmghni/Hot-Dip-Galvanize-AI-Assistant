/**
 * Retrieval lokal: hybrid search (BM25 + vektor) atas file JSON di
 * workers/ingest/.cache/ -- BELUM tersambung ke Postgres/pgvector (lihat
 * workers/ingest/README.md). Begitu ada DB, ganti loadChunks() dan
 * queryEmbedding() jadi query SQL; kontrak retrieve() tetap sama.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getOpenAIClient, EMBEDDING_MODEL, EMBEDDING_DIM } from "../llm/openai-client";
import { readBoolEnv } from "../env";
import { expandQuery } from "./query-expansion";
import { bm25Scores, tokenize } from "./bm25";
import { cosineSimilarity } from "./vector";

export interface RetrievedChunk {
  source: "AGA" | "GAA";
  url: string;
  title: string;
  section: string;
  standard_family: "ASTM" | "ISO/ASNZS" | "general";
  text: string;
  content_hash: string;
}

interface CachedChunk extends RetrievedChunk {
  embedding?: number[];
}

export interface RetrieveOptions {
  standard?: "ASTM" | "ISO/ASNZS";
  cacheDir?: string;
  topK?: number;
}

export interface RetrieveResult {
  chunks: RetrievedChunk[];
  confidence: "ok" | "low" | "no_context";
}

// `next dev`/`next start` di-jalankan dari apps/web (npm workspaces), jadi
// process.cwd() adalah apps/web -- naik 2 level untuk sampai ke repo root.
// Override via INGEST_CACHE_DIR bila runtime cwd berbeda.
const DEFAULT_CACHE_DIR =
  process.env.INGEST_CACHE_DIR || join(process.cwd(), "..", "..", "workers", "ingest", ".cache");
const RRF_K = 60;

/**
 * Apakah provider yang dikonfigurasi melayani endpoint embeddings.
 *
 * OPENAI_BASE_URL bisa diarahkan ke provider kompatibel-OpenAI yang melayani
 * chat tapi TIDAK punya embeddings sama sekali. Groq contohnya, dan itu sudah
 * diukur, bukan diasumsikan: `/embeddings` membalas 404 model_not_found dan
 * `/models` memuat nol model embedding. Tanpa saklar ini retrieval memanggil
 * endpoint itu sekali per request chat -- satu round-trip ~100-300 ms yang
 * dijamin gagal, hanya untuk kembali ke BM25.
 *
 * Saklar operator, bukan turunan dari base URL: menebak dari hostname berarti
 * menaruh allowlist provider pihak ketiga di dalam kode (fakta yang berubah
 * tanpa repo ini berubah) dan salah menilai gateway yang MEMANG melayani
 * embeddings. Default menyala, jadi salah ketik tidak bisa mematikannya.
 *
 * Dibaca saat dipanggil, bukan saat import, supaya test bisa memvariasikannya
 * per kasus.
 */
export function vectorSearchEnabled(): boolean {
  return readBoolEnv("RAG_VECTOR_SEARCH", true);
}
const LOW_CONFIDENCE_COSINE = 0.3;
// BM25 di sini skor MENTAH tanpa normalisasi, jadi angkanya hanya berarti
// relatif terhadap korpus. Diukur atas korpus Hub (30 chunk), query sudah
// di-expand, top-1 score:
//
//   in-domain   14.69  "kenapa hasil galvanis kusam abu-abu"
//   in-domain    8.08  "berapa ketebalan coating minimum ASTM A123 plat 10 mm"
//   in-domain    3.72  "berapa lama galvanis bertahan"
//   in-domain    2.90  "cara memperbaiki coating yang rusak"
//   OUT          2.89  "tips wawancara kerja pertama"
//   in-domain    1.71  "white rust saat penyimpanan"
//   OUT          1.66  "siapa presiden pertama Indonesia"
//   OUT          0.00  "resep rendang daging sapi"
//
// BAND-NYA TUMPANG TINDIH: in-domain terendah (1.71) ada DI BAWAH out-domain
// tertinggi (2.89), jadi tidak ada ambang tunggal yang memisahkan keduanya.
// Menaikkan ambang untuk menangkap "tips wawancara kerja" akan menandai
// "white rust saat penyimpanan" -- pertanyaan yang jelas in-domain dan ada
// isinya di korpus -- sebagai retrieval lemah, dan banner yang salah menyala
// pada jawaban benar justru melatih pengguna mengabaikannya.
//
// 0.5 karena itu dipertahankan: ia hanya menyaring yang benar-benar nol
// kecocokan. Perbaikan sebenarnya bukan menggeser angka ini melainkan
// menormalisasi BM25 sebelum di-threshold, dengan kasus di eval/ yang
// menjalankan query nyata atas cache nyata -- selama itu belum ada, ambang
// apa pun di sini adalah tebakan yang menyamar jadi pengukuran.
//
// Konsekuensi yang perlu disadari: dengan vector search mati, band "low"
// nyaris tak terjangkau -- nol kecocokan sudah jadi "no_context", dan
// kecocokan apa pun hampir selalu lewat 0.5. Jadi banner retrieval-lemah
// praktis tidak pernah menyala dalam konfigurasi ini.
//
// Catatan kedua: confidence diukur pada pemenang RRF, bukan pada skor BM25
// terbaik di antara chunk yang dikembalikan; keduanya bisa beda chunk.
const LOW_CONFIDENCE_BM25 = 0.5;

/**
 * content_hash sendirian bisa collide: dua halaman berbeda yang kebetulan
 * punya satu paragraf byte-identik (mis. boilerplate) menghasilkan hash yang
 * sama -- persis kasus yang sudah didokumentasikan & ditangani di
 * workers/ingest/src/galva_ingest/pipeline.py::_cache_key(). Gabungkan
 * dengan url supaya identitas chunk tetap unik di sisi retrieval juga.
 */
export function chunkKey(c: { url: string; content_hash: string }): string {
  return `${c.url}::${c.content_hash}`;
}

/** Dedup berdasarkan chunkKey(), mempertahankan urutan kemunculan pertama. */
export function dedupeChunks(chunks: RetrievedChunk[]): RetrievedChunk[] {
  const seen = new Set<string>();
  const result: RetrievedChunk[] = [];
  for (const c of chunks) {
    const key = chunkKey(c);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(c);
  }
  return result;
}

function loadChunks(cacheDir: string): CachedChunk[] {
  let files: string[];
  try {
    files = readdirSync(cacheDir).filter((f) => f.endsWith(".json"));
  } catch {
    return []; // .cache/ belum ada -- belum pernah crawl, bukan error.
  }
  return files
    .map((f) => {
      try {
        return JSON.parse(readFileSync(join(cacheDir, f), "utf-8")) as CachedChunk;
      } catch {
        return null;
      }
    })
    .filter((c): c is CachedChunk => c !== null);
}

async function queryEmbedding(query: string): Promise<number[] | null> {
  if (!vectorSearchEnabled()) return null; // lihat vectorSearchEnabled()

  try {
    const client = getOpenAIClient();
    const res = await client.embeddings.create({
      model: EMBEDDING_MODEL,
      input: query,
      dimensions: EMBEDDING_DIM,
    });
    return res.data[0]?.embedding ?? null;
  } catch {
    return null; // OpenAI down/tanpa key -- retrieval jatuh ke BM25 saja, bukan crash.
  }
}

let warnedAboutEmptyEmbeddings = false;

/**
 * Vector search menyala tapi cache dibangun tanpa vektor.
 *
 * Terjadi saat seseorang membalik RAG_VECTOR_SEARCH ke on tanpa menjalankan
 * ulang index-hub: query-nya ter-embed (satu round-trip berbayar per request)
 * tapi tiap chunk tidak punya `embedding`, jadi cosine kosong dan hasilnya
 * identik dengan BM25 saja -- lebih lambat, lebih mahal, tanpa satu pun
 * error. Menyalakan saklar saja tidak membangun ulang cache, jadi satu-satunya
 * hal yang bisa memberi tahu adalah log ini.
 */
function warnIfNoChunkEmbeddings(qEmbedding: number[] | null, candidates: CachedChunk[]): void {
  if (!qEmbedding || warnedAboutEmptyEmbeddings) return;
  if (candidates.some((c) => c.embedding)) return;

  warnedAboutEmptyEmbeddings = true;
  console.warn(
    "[rag] RAG_VECTOR_SEARCH aktif tapi tidak satu pun chunk punya embedding. " +
      "Query tetap di-embed (biaya + latensi) sementara hasilnya sama dengan BM25 saja. " +
      "Jalankan ulang `npm run index-hub` untuk membangun cache berikut vektornya.",
  );
}

function reciprocalRankFusion(rankings: string[][]): Map<string, number> {
  const fused = new Map<string, number>();
  for (const ranking of rankings) {
    ranking.forEach((id, rank) => {
      fused.set(id, (fused.get(id) ?? 0) + 1 / (RRF_K + rank + 1));
    });
  }
  return fused;
}

function rankByScore(scores: Map<string, number>): string[] {
  return [...scores.entries()]
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}

export async function retrieve(query: string, opts: RetrieveOptions = {}): Promise<RetrieveResult> {
  const cacheDir = opts.cacheDir ?? DEFAULT_CACHE_DIR;
  const topK = opts.topK ?? 6;

  const all = loadChunks(cacheDir);
  // "general" chunks (menyebut kedua keluarga standar) selalu diikutkan --
  // dikecualikan dari filter, bukan dari korpus, karena bisa relevan untuk
  // pertanyaan lintas-standar. Lihat hdg-rag-ingest source-map.md.
  const candidates = opts.standard
    ? all.filter((c) => c.standard_family === opts.standard || c.standard_family === "general")
    : all;

  if (candidates.length === 0) {
    return { chunks: [], confidence: "no_context" };
  }

  const expanded = expandQuery(query);
  const bm25Docs = candidates.map((c) => ({ id: chunkKey(c), tokens: tokenize(c.text) }));
  const bm25 = bm25Scores(expanded, bm25Docs);

  const qEmbedding = await queryEmbedding(expanded);
  warnIfNoChunkEmbeddings(qEmbedding, candidates);
  const cosine = new Map<string, number>();
  if (qEmbedding) {
    for (const c of candidates) {
      if (c.embedding) cosine.set(chunkKey(c), cosineSimilarity(qEmbedding, c.embedding));
    }
  }

  const fused = reciprocalRankFusion([rankByScore(bm25), rankByScore(cosine)]);
  const byKey = new Map(candidates.map((c) => [chunkKey(c), c]));

  const ranked = [...fused.entries()].sort((a, b) => b[1] - a[1]).slice(0, topK);

  if (ranked.length === 0) {
    return { chunks: [], confidence: "no_context" };
  }

  const topKey = ranked[0][0];
  const topCosine = cosine.get(topKey) ?? 0;
  const topBm25 = bm25.get(topKey) ?? 0;
  // "ok" butuh SALAH SATU sinyal kuat (OR), bukan keduanya lemah sekaligus
  // dulu ditulis sebagai AND yang justru berarti "keduanya harus lemah" --
  // itu bug: saat embedding tidak tersedia (cosine selalu 0 di bawah
  // ambang), match BM25 super lemah tetap lolos sebagai "ok" karena bukan
  // persis nol. Sekarang eksplisit: perlu skor yang benar-benar meyakinkan
  // di salah satu sisi.
  const confidence: RetrieveResult["confidence"] =
    topCosine >= LOW_CONFIDENCE_COSINE || topBm25 >= LOW_CONFIDENCE_BM25 ? "ok" : "low";

  const chunks = dedupeChunks(
    ranked
      .map(([key]) => byKey.get(key))
      .filter((c): c is CachedChunk => c !== undefined)
      .map(toRetrievedChunk),
  );

  return { chunks, confidence };
}

function toRetrievedChunk(c: CachedChunk): RetrievedChunk {
  return {
    source: c.source,
    url: c.url,
    title: c.title,
    section: c.section,
    standard_family: c.standard_family,
    text: c.text,
    content_hash: c.content_hash,
  };
}
