import type { ReactNode } from "react";

// eval/'s scripts/run-eval.tsx punya salinan pola-pola ini sendiri
// (MARKDOWN_LEAK_PATTERNS) untuk mendeteksi regresi FORMAT JAWABAN di
// jawaban chat sungguhan -- kalau menambah/mengubah pola di sini, cek juga
// file itu supaya cakupan deteksinya tidak diam-diam ketinggalan.
const BOLD_PATTERN = /(\*\*[^*\n]+\*\*)/g;
const HEADING_PREFIX = /^#{1,6}\s+/;
const BULLET_PREFIX = /^[*\-•]\s+/;
const CODE_FENCE_LINE = /^```.*$/;
const INLINE_CODE = /`([^`\n]+)`/g;

function stripLineDecoration(line: string): string {
  if (CODE_FENCE_LINE.test(line)) return "";
  return line.replace(HEADING_PREFIX, "").replace(BULLET_PREFIX, "");
}

/**
 * System prompt melarang model pakai markdown, tapi bold sudah terbukti
 * bocor di pengujian live -- jadi simbol dekoratif (heading "#", bullet
 * "-"/"*"/"•", code fence/backtick) dibersihkan di sini sebagai jaring
 * pengaman, bukan hanya diandalkan ke prompt. Bold tetap dirender jadi
 * <strong> karena itu penekanan yang masih berguna ditampilkan ke user,
 * bukan cuma noise seperti simbol lainnya.
 */
export function renderChatContent(text: string): ReactNode {
  const cleaned = text
    .split("\n")
    .map(stripLineDecoration)
    .join("\n")
    .replace(INLINE_CODE, "$1");

  return cleaned.split(BOLD_PATTERN).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      part
    ),
  );
}
