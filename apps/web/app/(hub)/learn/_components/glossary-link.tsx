import Link from "next/link";

/** Tautan istilah teknis ke /glossary#id di penyebutan pertama (checklist hdg-content-writer). */
export function G({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <Link
      href={`/glossary#${id}`}
      className="underline decoration-dotted decoration-steel-400 underline-offset-2 hover:text-steel-100"
    >
      {children}
    </Link>
  );
}
