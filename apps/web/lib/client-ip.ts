/**
 * Identitas pemanggil HTTP dari header edge yang tepercaya.
 *
 * Dipisah dari consumer-nya (rate limit, dan nanti /api/feedback yang
 * mencatat kualitas per pemanggil) karena isinya pengetahuan tentang edge
 * platform, bukan pengetahuan tentang rate limit. Satu rumah supaya kebijakan
 * trust ini tidak pernah punya dua versi yang bisa saling berbeda.
 *
 * JANGAN pakai x-forwarded-for di Render. Edge-nya (Cloudflare) TIDAK
 * menghapus nilai kiriman client: ia meng-APPEND IP asli, sehingga entri
 * paling kiri sepenuhnya dikontrol penyerang -- mengirim
 * `X-Forwarded-For: <uuid acak>` tiap request menghasilkan bucket baru setiap
 * kali, dan rate limit mana pun yang memakainya tidak pernah menyala. Entri
 * paling kanan juga tidak berguna: itu IP proxy internal Render, sama untuk
 * semua pengunjung. Yang di-OVERWRITE edge tiap request adalah
 * cf-connecting-ip dan true-client-ip, jadi hanya itu yang dipercaya.
 */

/** Bisa diubah lewat CLIENT_IP_HEADER supaya pindah platform (yang punya
 *  header tepercaya berbeda) tidak perlu ubah kode. */
const TRUSTED_IP_HEADERS: readonly string[] = process.env.CLIENT_IP_HEADER
  ? [process.env.CLIENT_IP_HEADER.toLowerCase()]
  : ["cf-connecting-ip", "true-client-ip"];

/** Kunci untuk trafik yang tidak bisa diidentifikasi. */
export const UNKNOWN_CLIENT_KEY = "unknown";

// State sekali-per-proses. Tidak di-inject seperti store rate limit karena
// yang ditandai memang kondisi tingkat-proses, bukan per-request; test
// mendapat state segar lewat vi.resetModules() + import dinamis.
let warnedAboutMissingHeader = false;

/**
 * Tanpa satu pun header tepercaya (mis. `next dev` lokal, atau request
 * langsung ke origin) kembalikan kunci bersama: seluruh trafik tak
 * teridentifikasi berbagi SATU jatah. Itu fail-closed dan disengaja --
 * memberi tiap request tak teridentifikasi jatah penuh sama saja dengan tidak
 * punya rate limit.
 */
export function clientKeyFromHeaders(
  headers: Headers,
  trusted: readonly string[] = TRUSTED_IP_HEADERS,
): string {
  for (const name of trusted) {
    const value = headers.get(name)?.trim();
    if (value) return normalizeClientKey(value);
  }

  // Jatuh ke kunci bersama itu fail-closed, TAPI konsekuensinya besar dan
  // tidak kelihatan: seluruh pengunjung berbagi satu jatah, dan request ke-9
  // dari siapa pun kena 429 tanpa ada yang bisa membedakannya dari rate limit
  // normal. Kehadiran cf-connecting-ip/true-client-ip di Render adalah
  // kesimpulan tentang perilaku edge-nya, bukan kontrak yang didokumentasikan
  // -- jadi kalau asumsi itu meleset, log ini yang memberi tahu. Sekali per
  // proses: ini hot path, dan satu baris sudah cukup untuk menandai kondisi
  // yang berlaku untuk semua request, bukan untuk satu request.
  if (!warnedAboutMissingHeader) {
    warnedAboutMissingHeader = true;
    console.warn(
      `[client-ip] Tidak ada header tepercaya (${trusted.join(", ")}). ` +
        `Semua pemanggil tak teridentifikasi berbagi satu jatah rate limit. ` +
        `Setel CLIENT_IP_HEADER ke header yang benar-benar dikirim edge.`,
    );
  }
  return UNKNOWN_CLIENT_KEY;
}


/**
 * Perlebar alamat IPv6 jadi 8 grup penuh, atau null bila bukan IPv6 valid.
 * Tiap grup dinormalkan (tanpa nol di depan, huruf kecil) supaya
 * `2001:0db8:...` dan `2001:db8:...` tidak jadi dua kunci berbeda.
 */
function expandIPv6(addr: string): string[] | null {
  const zoneless = addr.split("%")[0].toLowerCase();
  if (zoneless.includes(".")) return null; // IPv4 atau IPv4-mapped

  const halves = zoneless.split("::");
  if (halves.length > 2) return null;

  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];

  let groups: string[];
  if (halves.length === 1) {
    if (head.length !== 8) return null;
    groups = head;
  } else {
    const fill = 8 - head.length - tail.length;
    if (fill < 1) return null;
    groups = [...head, ...Array<string>(fill).fill("0"), ...tail];
  }

  const normalized: string[] = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    normalized.push(parseInt(g, 16).toString(16));
  }
  return normalized;
}

/**
 * Lipat alamat ke unit yang masuk akal untuk dihitung.
 *
 * IPv6 dipersempit ke prefix /64. Tanpa ini, kunci /128 penuh membuat SETIAP
 * consumer yang menghitung per-kunci bisa dilewati total: satu /64 yang
 * ter-routing adalah standar di VM cloud dan mayoritas IPv6 rumahan, jadi
 * penyerang bisa mengirim tiap request dari alamat baru, tidak pernah
 * mengenai hitungan yang sama dua kali, sekaligus menumbuhkan store satu
 * entri per alamat. /64 adalah unit alokasi IPv6 terkecil yang lazim, jadi
 * memperlakukannya sebagai satu pemanggil cocok dengan cara alamat
 * sesungguhnya dibagikan.
 *
 * IPv4 dibiarkan utuh: /32 memang sudah satu pelanggan.
 */
export function normalizeClientKey(raw: string): string {
  const groups = expandIPv6(raw);
  if (!groups) return raw;
  return `${groups.slice(0, 4).join(":")}::/64`;
}
