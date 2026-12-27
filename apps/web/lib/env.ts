/**
 * Pembacaan nilai konfigurasi dari environment.
 */

/**
 * Baca bilangan bulat dari env, gagal keras bila tidak masuk akal.
 *
 * `Number(x) || default` menelan dua kasus berbahaya diam-diam: nilai 0 yang
 * memang disengaja (mis. CHAT_RATE_LIMIT=0 untuk memblokir endpoint saat
 * insiden) jatuh balik ke default, begitu juga salah ketik seperti "delapan"
 * lewat NaN. Dua-duanya membuat operator yakin sebuah nilai berlaku padahal
 * tidak, tanpa log maupun error.
 */
export function readIntEnv(
  name: string,
  fallback: number,
  { min }: { min: number },
  env: Record<string, string | undefined> = process.env,
): number {
  const raw = env[name];
  if (raw === undefined || raw.trim() === "") return fallback;

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < min) {
    throw new Error(`${name} harus bilangan bulat >= ${min}, dapat "${raw}"`);
  }
  return parsed;
}

/**
 * Baca saklar boolean dari env.
 *
 * Kosakata "mati" dibuat eksplisit dan lebih dari satu kata: operator yang
 * menulis RAG_VECTOR_SEARCH=false wajar mengira itu mematikan sesuatu, dan
 * perbandingan `!== "off"` saja akan diam-diam membiarkannya menyala. Nilai
 * tak dikenal jatuh ke fallback -- salah ketik tidak boleh mematikan fitur
 * tanpa suara.
 */
const FALSEY = new Set(["off", "false", "0", "no"]);
const TRUTHY = new Set(["on", "true", "1", "yes"]);

export function readBoolEnv(
  name: string,
  fallback: boolean,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const raw = env[name]?.trim().toLowerCase();
  if (!raw) return fallback;
  if (FALSEY.has(raw)) return false;
  if (TRUTHY.has(raw)) return true;
  return fallback;
}
