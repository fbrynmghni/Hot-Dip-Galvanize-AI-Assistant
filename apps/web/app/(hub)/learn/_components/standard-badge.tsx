const STD_COLOR: Record<string, string> = {
  ASTM: "text-kettle-red-bright border-kettle-red-bright/40",
  ISO: "text-zinc-blue-bright border-zinc-blue-bright/40",
  "AS/NZS": "text-hazard-yellow border-hazard-yellow/40",
};

/**
 * Label standar untuk mencegah angka ASTM dan ISO/AS-NZS tercampur tanpa
 * label di satu tabel/paragraf (CLAUDE.md aturan #3).
 */
export function StdBadge({ std }: { std: "ASTM" | "ISO" | "AS/NZS" }) {
  return (
    <span
      className={`stamp-label inline-block rounded border px-1.5 py-0.5 ${STD_COLOR[std]}`}
    >
      {std}
    </span>
  );
}
