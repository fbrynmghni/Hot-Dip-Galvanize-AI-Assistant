/**
 * Index konten Knowledge Hub (/learn/*) yang kita tulis sendiri ke dalam
 * cache RAG yang sama dibaca oleh lib/rag/retrieve.ts -- supaya chat bisa
 * retrieve dari artikel Hub, bukan cuma dari hasil crawl AGA/GAA di
 * workers/ingest/.cache/.
 *
 * BUKAN crawler pihak ketiga: tidak ada robots.txt/CRAWLER_CONTACT_EMAIL di
 * sini karena kontennya milik kita sendiri, bukan diambil dari server orang
 * lain. Yang tetap berlaku dari aturan #9/#11 CLAUDE.md: setiap chunk yang
 * di-index harus membawa sitasi AGA/GAA yang nyata (lihat hub-extract.ts) --
 * bagian artikel yang tidak mengutip AGA/GAA (glosarium, /sources, blok
 * editorial tanpa <Cite>) sengaja TIDAK di-index di sini. Angka standar
 * (tabel di specifications.tsx) juga sengaja dilewati -- itu tetap harus
 * datang dari tool deterministik + packages/engineering-config (aturan #1),
 * bukan dari teks Hub yang di-paraphrase lalu di-embed, supaya tidak bisa
 * basi diam-diam kalau config-nya di-update tapi index RAG tidak.
 *
 * Idempotent penuh setiap run: semua file `hub-*.json` lama di cache dir
 * dihapus dulu lalu ditulis ulang dari nol. Beda dengan pipeline Python
 * (yang skip re-embed konten tak berubah demi sopan ke server AGA/GAA),
 * di sini tidak ada server pihak ketiga yang perlu dihormati dan jumlah
 * chunk kecil, jadi re-embed penuh tiap run jauh lebih sederhana dan tidak
 * berisiko meninggalkan chunk basi dengan teks lama -- lihat catatan
 * "supersedes" di pipeline.py untuk kelas masalah staleness yang sengaja
 * dihindari dengan pendekatan ini.
 *
 * Jalankan dari apps/web/:
 *   npm run index-hub -- --no-embed   # extract + tulis chunk tanpa panggil OpenAI
 *   npm run index-hub                 # extract + embed (OPENAI_API_KEY wajib)
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";

import { ARTICLES, COMPONENTS } from "../app/(hub)/learn/_registry";
import { extractCitedChunks, type HubChunkDraft } from "../lib/rag/hub-extract";
import { inferStandardFamily } from "../lib/rag/standard-family";
import { getOpenAIClient, EMBEDDING_MODEL, EMBEDDING_DIM } from "../lib/llm/openai-client";
import { chunkKey, vectorSearchEnabled } from "../lib/rag/retrieve";

// .env dimuat oleh runner (`tsx --env-file-if-exists` di package.json), BUKAN
// di sini. Panggilan dotenv di dalam file berjalan setelah blok import yang
// di-hoist, sehingga const turunan-env di modul yang di-import (EMBEDDING_DIM,
// CHAT_MODEL) terlanjur dihitung dari env shell dan mengabaikan .env.

// Samakan dengan DEFAULT_CACHE_DIR di lib/rag/retrieve.ts -- next dev/start
// dijalankan dari apps/web, jadi process.cwd() ada di apps/web juga saat
// script ini dijalankan lewat `npm run index-hub` dari folder yang sama.
const DEFAULT_CACHE_DIR =
  process.env.INGEST_CACHE_DIR || join(process.cwd(), "..", "..", "workers", "ingest", ".cache");
const HUB_FILE_PREFIX = "hub-";

interface HubChunkOut {
  source: "AGA" | "GAA";
  url: string;
  title: string;
  section: string;
  standard_family: ReturnType<typeof inferStandardFamily>;
  text: string;
  content_hash: string;
  embedding?: number[];
}

function contentHash(text: string): string {
  return createHash("sha256").update(text, "utf-8").digest("hex");
}

// Nama file harus filesystem-safe, jadi tidak bisa langsung memakai
// chunkKey() apa adanya (URL mengandung "/" dan ":") -- tapi identitas
// chunk yang dipakai tetap chunkKey() yang sama dengan retrieve.ts, supaya
// tidak ada dua definisi "apa yang membuat satu chunk unik".
function cacheKey(draft: HubChunkDraft, hash: string): string {
  const idTag = contentHash(chunkKey({ url: draft.url, content_hash: hash })).slice(0, 16);
  return `${HUB_FILE_PREFIX}${idTag}`;
}

function extractAllChunks(): HubChunkDraft[] {
  const drafts: HubChunkDraft[] = [];
  for (const { slug } of ARTICLES) {
    const Article = COMPONENTS[slug];
    if (!Article) {
      throw new Error(`Artikel "${slug}" ada di _registry.ts tapi tidak ada di COMPONENTS map.`);
    }
    const html = renderToStaticMarkup(<Article />);
    drafts.push(...extractCitedChunks(html));
  }
  return drafts;
}

async function embedTexts(texts: string[]): Promise<number[][]> {
  const client = getOpenAIClient();
  const res = await client.embeddings.create({
    model: EMBEDDING_MODEL,
    input: texts,
    dimensions: EMBEDDING_DIM,
  });
  return res.data.map((d) => d.embedding);
}

function clearPreviousHubChunks(cacheDir: string): number {
  if (!existsSync(cacheDir)) return 0;
  const stale = readdirSync(cacheDir).filter((f) => f.startsWith(HUB_FILE_PREFIX) && f.endsWith(".json"));
  for (const f of stale) rmSync(join(cacheDir, f));
  return stale.length;
}

async function run({ cacheDir = DEFAULT_CACHE_DIR, embed = true } = {}): Promise<void> {
  mkdirSync(cacheDir, { recursive: true });

  const drafts = extractAllChunks();
  if (drafts.length === 0) {
    console.warn("Tidak ada chunk yang diekstrak -- cek apakah _content/*.tsx masih punya <Cite>.");
    return;
  }

  const chunks: HubChunkOut[] = drafts.map((d) => ({
    source: d.source,
    url: d.url,
    title: d.title,
    section: d.section,
    standard_family: inferStandardFamily(d.source, d.text),
    text: d.text,
    content_hash: contentHash(d.text),
  }));

  // Embed dulu (bisa gagal -- mis. OPENAI_API_KEY belum dimuat) SEBELUM
  // menghapus chunk lama, supaya cache yang sudah ada tidak ikut hilang
  // kalau langkah ini gagal di tengah jalan.
  if (embed) {
    const vectors = await embedTexts(chunks.map((c) => c.text));
    chunks.forEach((c, i) => {
      c.embedding = vectors[i];
    });
  }

  const removed = clearPreviousHubChunks(cacheDir);
  if (removed) console.log(`Hapus ${removed} chunk Hub lama sebelum menulis yang baru.`);

  for (const chunk of chunks) {
    const key = cacheKey(chunk, chunk.content_hash);
    writeFileSync(join(cacheDir, `${key}.json`), JSON.stringify(chunk, null, 2), "utf-8");
  }

  console.log(`Selesai: ${chunks.length} chunk Hub ditulis ke ${cacheDir}${embed ? "" : " (tanpa embedding)"}.`);
}

async function main() {
  // Juga mati kalau provider-nya memang tidak punya embeddings. Tanpa ini,
  // RAG_VECTOR_SEARCH=off (runtime) dan --no-embed (build) adalah dua
  // deklarasi fakta yang sama yang bisa saling berbeda: operator yang
  // menyalakan ulang vector search akan mendapat cache yang dibangun tanpa
  // vektor sama sekali, dan gejalanya cosine 0 untuk setiap chunk tanpa error.
  const noEmbed = process.argv.includes("--no-embed") || !vectorSearchEnabled();
  await run({ embed: !noEmbed });
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
