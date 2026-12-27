/**
 * Rate limit untuk /api/chat.
 *
 * Implementasi sliding-window log in-memory: tiap kunci menyimpan timestamp
 * request yang masih di dalam window. Dipilih ketimbang fixed window karena
 * fixed window mengizinkan burst 2x limit di perbatasan window -- pada
 * endpoint yang tiap panggilannya memicu reasoning model berbayar, burst itu
 * bukan detail akademis.
 *
 * BATAS YANG DISADARI: state ada di memori proses, jadi hitungan ini hanya
 * benar selama aplikasi berjalan sebagai SATU instance (Render free/starter
 * tanpa autoscaling). Begitu instance di-scale > 1, tiap instance punya
 * hitungan sendiri dan limit efektif jadi limit x jumlah instance. Saat itu
 * terjadi, ganti isi store ke Upstash Redis (lihat arsitektur "Fase 2" di
 * CLAUDE.md); karena route handler cuma memanggil enforceChatRateLimit(),
 * penggantian itu tidak menyentuh route mana pun.
 */

import { NextResponse } from "next/server";
import { readIntEnv } from "./env";
import { clientKeyFromHeaders } from "./client-ip";

export interface RateLimitRule {
  /** Request maksimum per window. 0 memblokir total. */
  limit: number;
  /** Panjang window dalam milidetik. */
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  /** Sisa jatah setelah keputusan ini. */
  remaining: number;
  /** Detik sampai slot berikutnya tersedia; 0 bila diizinkan. */
  retryAfterSeconds: number;
}

export interface RateLimitStore {
  hits: Map<string, number[]>;
  lastPrunedAt: number;
}

/**
 * Batas keras jumlah kunci yang dilacak.
 *
 * Diperlukan karena prune hanya ter-amortisasi: tanpa cap, banjir request
 * dari banyak kunci berbeda menumbuhkan Map tanpa batas di dalam satu window
 * -- pada instance `plan: free` (512 MB) itu OOM yang masuk akal, dan OOM
 * berarti seluruh situs mati, bukan sekadar chat yang dibatasi.
 *
 * Eviction-nya FIFO (Map mempertahankan urutan insert), bukan LRU. Trade-off
 * yang disadari: di bawah banjir yang memutar kunci, bucket pemanggil yang
 * sudah kena limit bisa ikut ter-evict dan ia dapat jatah baru. Itu lebih
 * baik daripada proses mati -- rate limit yang bocor sebagian masih
 * membatasi, proses yang OOM tidak membatasi apa pun.
 */
export const MAX_TRACKED_KEYS = 10_000;

export function createRateLimitStore(now: number): RateLimitStore {
  return { hits: new Map(), lastPrunedAt: now };
}

/** Hit yang masih dihitung. Satu-satunya tempat semantik tepi window
 *  didefinisikan -- checkRateLimit dan prune sama-sama lewat sini supaya
 *  keduanya tidak bisa diam-diam berbeda pendapat soal `>` vs `>=`. */
function liveHits(hits: readonly number[], rule: RateLimitRule, now: number): number[] {
  const windowStart = now - rule.windowMs;
  return hits.filter((t) => t > windowStart);
}

/**
 * Buang kunci yang seluruh hit-nya sudah kedaluwarsa.
 *
 * Tanpa ini Map tumbuh satu entri per kunci selamanya -- kebocoran memori
 * pelan di proses yang hidup lama.
 *
 * Prune sendirian TIDAK memberi batas memori absolut: ia digerakkan request
 * (trafik berhenti tepat setelah periode sibuk = key set puncak tertahan
 * selama proses hidup) dan paling sering sekali per window, jadi di tengah
 * banjir request store masih bisa tumbuh tak terbatas di dalam window itu.
 * Batas kerasnya datang dari MAX_TRACKED_KEYS di checkRateLimit.
 *
 * Mempersempit kunci (lihat normalizeClientKey) mengurangi kardinalitas, tapi
 * tidak menghilangkan masalahnya: penyerang yang memegang blok lebih besar
 * dari satu /64 tetap bisa memutar kunci.
 */
export function pruneRateLimitStore(store: RateLimitStore, rule: RateLimitRule, now: number): void {
  for (const [key, hits] of store.hits) {
    const live = liveHits(hits, rule, now);
    if (live.length === 0) store.hits.delete(key);
    else if (live.length !== hits.length) store.hits.set(key, live);
  }
  store.lastPrunedAt = now;
}

/**
 * Mencatat satu percobaan request dan memutuskan boleh/tidak.
 *
 * MEMUTASI `store`: request yang diizinkan dicatat ke dalamnya. Panggil sekali
 * per request -- memanggil dua kali untuk request yang sama memakan dua jatah.
 *
 * Prune ter-amortisasi dijalankan di sini, paling sering sekali per window.
 * Prune penuh di SETIAP request berbiaya O(jumlah kunci hidup), jadi store
 * yang membengkak akan berubah dari kebocoran memori jadi kelelahan CPU yang
 * ikut dibayar request sah. Hit basi milik kunci yang sedang diperiksa sudah
 * dibuang di bawah (lazy eviction), jadi prune penuh hanya perlu untuk kunci
 * yang tidak pernah disentuh lagi -- dan itu tidak mendesak.
 */
export function checkRateLimit(
  store: RateLimitStore,
  key: string,
  rule: RateLimitRule,
  now: number,
): RateLimitDecision {
  if (now - store.lastPrunedAt >= rule.windowMs) pruneRateLimitStore(store, rule, now);

  const hits = liveHits(store.hits.get(key) ?? [], rule, now);

  if (hits.length >= rule.limit) {
    // hits[0] = hit tertua yang masih dihitung; slot bebas begitu ia keluar
    // dari window. `?? now` menangani rule.limit 0, yang menolak dengan hits
    // kosong -- tanpa itu hits[0] undefined dan hasilnya NaN.
    // Math.max(1, ...) supaya Retry-After tidak pernah 0 untuk request yang
    // ditolak; client yang menurut akan retry terlalu cepat.
    const retryAfterMs = (hits[0] ?? now) + rule.windowMs - now;
    // Hanya tulis balik kalau ada yang perlu diingat. Dengan rule.limit 0
    // (kill-switch insiden) penolakan terjadi dengan hits KOSONG, dan menulis
    // entri kosong untuk tiap kunci baru akan melewati MAX_TRACKED_KEYS --
    // cap-nya ada di jalur izin, yang tak pernah tercapai saat limit 0. Itu
    // persis mode yang dinyalakan SAAT banjir request.
    if (hits.length > 0) store.hits.set(key, hits);
    return { allowed: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }

  // Cap dicek hanya saat menambah kunci baru: kunci yang sudah dilacak tidak
  // menambah ukuran Map.
  if (hits.length === 0 && store.hits.size >= MAX_TRACKED_KEYS && !store.hits.has(key)) {
    const oldest = store.hits.keys().next();
    if (!oldest.done) store.hits.delete(oldest.value);
  }

  hits.push(now);
  store.hits.set(key, hits);
  return { allowed: true, remaining: rule.limit - hits.length, retryAfterSeconds: 0 };
}

/** Angka default; override lewat env tanpa ubah kode. */
export const CHAT_RATE_LIMIT_RULE: RateLimitRule = {
  limit: readIntEnv("CHAT_RATE_LIMIT", 8, { min: 0 }),
  windowMs: readIntEnv("CHAT_RATE_WINDOW_MS", 60_000, { min: 1 }),
};

// Dimiliki modul ini, bukan route: umurnya harus seumur proses. Kalau route
// yang memegangnya, HMR di `next dev` membagikan store kosong tiap recompile
// dan limiter diam-diam ter-reset persis saat sedang diuji.
const chatStore = createRateLimitStore(Date.now());

/**
 * Gerbang rate limit untuk route chat.
 *
 * Mengembalikan Response 429 bila harus ditolak, atau null bila boleh lanjut.
 * Urutan panggilan, kepemilikan store, dan bentuk respons 429 (kode error,
 * pesan, header Retry-After) ada di sini supaya route berikutnya tidak perlu
 * menurunkan ulang semuanya dengan benar.
 *
 * Panggil SEBELUM membaca body: pemanggil yang sudah kena limit tidak boleh
 * bisa memaksa server membaca & mem-parse JSON.
 */
export function enforceChatRateLimit(request: Request, now: number = Date.now()): Response | null {
  const decision = checkRateLimit(
    chatStore,
    clientKeyFromHeaders(request.headers),
    CHAT_RATE_LIMIT_RULE,
    now,
  );

  if (decision.allowed) return null;

  return NextResponse.json(
    {
      error: "rate_limited",
      detail: `Terlalu banyak permintaan. Coba lagi dalam ${decision.retryAfterSeconds} detik.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(decision.retryAfterSeconds),
        "X-RateLimit-Limit": String(CHAT_RATE_LIMIT_RULE.limit),
        "X-RateLimit-Remaining": String(decision.remaining),
      },
    },
  );
}
