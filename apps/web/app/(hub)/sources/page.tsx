import type { Metadata } from "next";
import { SOURCES, type SourceEntry } from "@/lib/content/sources";
import { HubPageHeader } from "../learn/_components/article-shell";

export const metadata: Metadata = {
  title: "Sumber — GalvaAI",
  description: "Daftar sumber AGA & GAA yang disitasi di knowledge hub GalvaAI.",
};

const ORG_SECTIONS: { org: SourceEntry["org"]; label: string; headingClass: string }[] = [
  { org: "AGA", label: "AGA — American Galvanizers Association", headingClass: "text-kettle-red-bright" },
  { org: "GAA", label: "GAA — Galvanizers Association of Australia", headingClass: "text-zinc-blue-bright" },
];

function groupByOrg(sources: SourceEntry[]): Record<SourceEntry["org"], SourceEntry[]> {
  const groups: Record<SourceEntry["org"], SourceEntry[]> = { AGA: [], GAA: [] };
  for (const s of sources) groups[s.org].push(s);
  return groups;
}

export default function SourcesPage() {
  const byOrg = groupByOrg(SOURCES);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 sm:px-10">
      <HubPageHeader tag="HUB · SUMBER" title="Sumber & atribusi">
        GalvaAI memparafrase dan menautkan halaman terbuka AGA (
        <a
          href="https://galvanizeit.org/"
          className="underline decoration-dotted hover:text-steel-100"
        >
          galvanizeit.org
        </a>
        ) dan GAA (
        <a href="https://gaa.com.au/" className="underline decoration-dotted hover:text-steel-100">
          gaa.com.au
        </a>
        ) — tidak menyalin paragraf utuh, tidak memuat teks standar ASTM/ISO/AS-NZS yang
        berbayar, dan tidak mengklaim afiliasi resmi dengan kedua asosiasi. Lihat aturan hak
        cipta lengkap di skill <code className="font-mono text-steel-100">hdg-rag-ingest</code>.
      </HubPageHeader>

      {ORG_SECTIONS.map(({ org, label, headingClass }, i) => (
        <section key={org} className={i < ORG_SECTIONS.length - 1 ? "mb-8" : undefined}>
          <h2 className={`stamp-label mb-3 ${headingClass}`}>{label}</h2>
          <ul className="panel-riveted divide-y divide-panel-border">
            {byOrg[org].map((s) => (
              <li key={s.href} className="p-3 text-sm">
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-steel-300 hover:text-steel-100">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
