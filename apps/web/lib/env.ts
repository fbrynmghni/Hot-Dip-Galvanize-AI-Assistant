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
