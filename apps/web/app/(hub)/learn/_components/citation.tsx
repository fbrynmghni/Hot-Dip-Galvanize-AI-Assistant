const ORG_COLOR: Record<string, string> = {
  AGA: "text-kettle-red-bright border-kettle-red-bright/40",
  GAA: "text-zinc-blue-bright border-zinc-blue-bright/40",
};

/**
 * Sitasi inline wajib per CLAUDE.md aturan #9. `note` singkat menjadi title
 * (tooltip + aria-label) — judul artikel sumber, bukan parafrase klaimnya
 * sendiri, supaya pembaca tahu dokumen apa yang ditautkan sebelum klik.
 */
export function Cite({
  org,
  href,
  note,
}: {
  org: "AGA" | "GAA";
  href: string;
  note: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={note}
      aria-label={`Sumber ${org}: ${note}`}
      className={`ml-1 whitespace-nowrap rounded border px-1 py-0.5 align-middle font-mono text-[0.65rem] uppercase tracking-wide transition-colors hover:bg-steel-800 ${ORG_COLOR[org]}`}
    >
      {org}
    </a>
  );
}
