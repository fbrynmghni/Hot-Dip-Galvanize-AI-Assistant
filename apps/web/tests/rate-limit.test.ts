import { describe, expect, it } from "vitest";
import {
  CHAT_RATE_LIMIT_RULE,
  MAX_TRACKED_KEYS,
  checkRateLimit,
  createRateLimitStore,
  enforceChatRateLimit,
  pruneRateLimitStore,
  type RateLimitRule,
  type RateLimitStore,
} from "@/lib/rate-limit";

const RULE: RateLimitRule = { limit: 3, windowMs: 60_000 };
const T0 = 1_700_000_000_000;

function freshStore(): RateLimitStore {
  return createRateLimitStore(T0);
}

/** Habiskan jatah satu kunci, supaya tiap test hanya menyisakan baris yang
 *  membedakannya. */
function fill(store: RateLimitStore, key = "ip", at = T0): void {
  for (let i = 0; i < RULE.limit; i++) checkRateLimit(store, key, RULE, at);
}

describe("checkRateLimit", () => {
  it("mengizinkan request sampai tepat batas limit", () => {
    const store = freshStore();
    const decisions = [0, 1, 2].map((i) => checkRateLimit(store, "ip", RULE, T0 + i));

    expect(decisions.map((d) => d.allowed)).toEqual([true, true, true]);
    expect(decisions.map((d) => d.remaining)).toEqual([2, 1, 0]);
  });

  it("menolak request ke-(limit+1) di dalam window", () => {
    const store = freshStore();
    fill(store);

    expect(checkRateLimit(store, "ip", RULE, T0).allowed).toBe(false);
  });

  it("tidak memakan jatah saat menolak -- penolakan tidak memperpanjang blokir", () => {
    const store = freshStore();
    fill(store);
    for (let i = 0; i < 5; i++) checkRateLimit(store, "ip", RULE, T0 + 1_000);

    expect(checkRateLimit(store, "ip", RULE, T0 + RULE.windowMs + 1).allowed).toBe(true);
  });

  it.each([
    [RULE.windowMs - 1, false],
    [RULE.windowMs, true],
  ])("pada offset +%i dari hit tertua, allowed = %s", (offset, expected) => {
    const store = freshStore();
    fill(store);

    expect(checkRateLimit(store, "ip", RULE, T0 + offset).allowed).toBe(expected);
  });

  it("menghitung tiap kunci secara terpisah", () => {
    const store = freshStore();
    fill(store, "ip-a");

    expect(checkRateLimit(store, "ip-a", RULE, T0).allowed).toBe(false);
    expect(checkRateLimit(store, "ip-b", RULE, T0).allowed).toBe(true);
  });

  it("retryAfterSeconds minimal 1 detik, tidak pernah 0 saat ditolak", () => {
    const store = freshStore();
    fill(store);

    // Sisa 1 ms -> pembulatan naif ke detik memberi 0 dan memicu retry ketat
    // dari client yang patuh.
    expect(checkRateLimit(store, "ip", RULE, T0 + RULE.windowMs - 1).retryAfterSeconds).toBe(1);
  });

  it("retryAfterSeconds dihitung dari hit tertua yang masih dalam window", () => {
    const store = freshStore();
    fill(store);

    expect(checkRateLimit(store, "ip", RULE, T0 + 20_000).retryAfterSeconds).toBe(40);
  });

  it("limit 0 memblokir semuanya tanpa menghasilkan NaN", () => {
    const store = freshStore();
    const decision = checkRateLimit(store, "ip", { limit: 0, windowMs: 60_000 }, T0);

    // hits kosong -> hits[0] undefined; jalur tanpa `?? now` menghasilkan NaN.
    expect(decision.allowed).toBe(false);
    expect(decision.retryAfterSeconds).toBe(60);
  });

  it("prune ter-amortisasi: kunci basi dibuang begitu satu window berlalu", () => {
    const store = freshStore();
    checkRateLimit(store, "basi", RULE, T0);

    // Masih di dalam window: belum ada prune penuh, kunci basi tetap ada.
    checkRateLimit(store, "lain", RULE, T0 + RULE.windowMs - 1);
    expect(store.hits.has("basi")).toBe(true);

    // Satu window terlewati: prune jalan dan kunci basi hilang.
    checkRateLimit(store, "lain", RULE, T0 + RULE.windowMs);
    expect(store.hits.has("basi")).toBe(false);
  });
});

describe("pruneRateLimitStore", () => {
  it("menghapus kunci yang semua hit-nya kedaluwarsa", () => {
    const store = freshStore();
    checkRateLimit(store, "ip", RULE, T0);

    pruneRateLimitStore(store, RULE, T0 + RULE.windowMs + 1);
    expect(store.hits.size).toBe(0);
  });

  it("mempertahankan kunci yang masih punya hit aktif, membuang yang basi saja", () => {
    const store = freshStore();
    checkRateLimit(store, "ip", RULE, T0);
    checkRateLimit(store, "ip", RULE, T0 + 50_000);

    pruneRateLimitStore(store, RULE, T0 + RULE.windowMs + 1);
    expect(store.hits.get("ip")).toEqual([T0 + 50_000]);
  });
});

describe("enforceChatRateLimit", () => {
  const req = (ip: string) => new Request("https://x/api/chat", { headers: { "cf-connecting-ip": ip } });

  it("mengembalikan null selama masih di bawah limit", () => {
    expect(enforceChatRateLimit(req("198.51.100.1"))).toBeNull();
  });

  it("mengembalikan 429 dengan Retry-After setelah limit terlampaui", async () => {
    const ip = "198.51.100.2";
    for (let i = 0; i < CHAT_RATE_LIMIT_RULE.limit; i++) {
      expect(enforceChatRateLimit(req(ip))).toBeNull();
    }

    const blocked = enforceChatRateLimit(req(ip));
    expect(blocked?.status).toBe(429);
    expect(Number(blocked?.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(blocked?.headers.get("X-RateLimit-Remaining")).toBe("0");
    await expect(blocked?.json()).resolves.toMatchObject({ error: "rate_limited" });
  });

  it("limit satu pemanggil tidak ikut memblokir pemanggil lain", () => {
    const ip = "198.51.100.3";
    for (let i = 0; i < CHAT_RATE_LIMIT_RULE.limit; i++) enforceChatRateLimit(req(ip));

    expect(enforceChatRateLimit(req(ip))?.status).toBe(429);
    expect(enforceChatRateLimit(req("198.51.100.4"))).toBeNull();
  });
});

describe("CHAT_RATE_LIMIT_RULE", () => {
  it("punya default yang aman tanpa env", () => {
    expect(CHAT_RATE_LIMIT_RULE.limit).toBeGreaterThan(0);
    expect(CHAT_RATE_LIMIT_RULE.windowMs).toBeGreaterThan(0);
  });
});

describe("MAX_TRACKED_KEYS", () => {
  it("membatasi jumlah kunci yang dilacak", () => {
    const store = freshStore();
    // Lebih banyak kunci unik daripada cap: Map tidak boleh melewati cap.
    for (let i = 0; i < MAX_TRACKED_KEYS + 50; i++) {
      checkRateLimit(store, `ip-${i}`, RULE, T0);
    }

    expect(store.hits.size).toBeLessThanOrEqual(MAX_TRACKED_KEYS);
  });

  it("limit 0 tidak menumbuhkan store -- kill-switch tidak boleh jadi vektor OOM", () => {
    const store = freshStore();
    const blockAll: RateLimitRule = { limit: 0, windowMs: 60_000 };

    // Kill-switch insiden dinyalakan justru SAAT banjir request. Penolakan
    // terjadi dengan hits kosong, dan cap-nya ada di jalur izin yang tak
    // pernah tercapai -- jadi entri kosong tidak boleh ditulis sama sekali.
    for (let i = 0; i < MAX_TRACKED_KEYS + 500; i++) {
      expect(checkRateLimit(store, `ip-${i}`, blockAll, T0).allowed).toBe(false);
    }

    expect(store.hits.size).toBe(0);
  });

  it("meng-evict kunci tertua, bukan yang baru masuk", () => {
    const store = freshStore();
    for (let i = 0; i < MAX_TRACKED_KEYS; i++) checkRateLimit(store, `ip-${i}`, RULE, T0);

    checkRateLimit(store, "pendatang-baru", RULE, T0);

    expect(store.hits.has("ip-0")).toBe(false);
    expect(store.hits.has("pendatang-baru")).toBe(true);
  });

  it("kunci yang sudah dilacak tidak memicu eviction", () => {
    const store = freshStore();
    for (let i = 0; i < MAX_TRACKED_KEYS; i++) checkRateLimit(store, `ip-${i}`, RULE, T0);

    // Request kedua dari kunci yang sudah ada tidak menambah ukuran Map, jadi
    // tidak boleh mengorbankan kunci lain.
    checkRateLimit(store, "ip-5", RULE, T0);

    expect(store.hits.size).toBe(MAX_TRACKED_KEYS);
    expect(store.hits.has("ip-0")).toBe(true);
  });
});
