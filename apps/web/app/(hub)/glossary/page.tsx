import type { Metadata } from "next";
import { GLOSSARY } from "@/lib/content/glossary";
import { MICRON_PER_MIL, ZINC_DENSITY_G_CM3, GM2_PER_OZFT2 } from "@/lib/tools/units";
import { HubPageHeader } from "../learn/_components/article-shell";

export const metadata: Metadata = {
  title: "Glosarium — GalvaAI",
  description: "Istilah HDG (EN ↔ ID) dan tabel konversi satuan.",
};

export default function GlossaryPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 sm:px-10">
      <HubPageHeader tag="HUB · GLOSARIUM" title="Glosarium">
        Istilah teknis HDG ditulis dalam Bahasa Inggris karena itulah yang muncul di
        spesifikasi proyek, PO, dan laporan inspeksi. Artikel di{" "}
        <code className="font-mono text-steel-100">/learn</code> menautkan ke sini pada
        penyebutan pertama.
      </HubPageHeader>

      <dl className="panel-riveted divide-y divide-panel-border">
        {GLOSSARY.map((g) => (
          <div key={g.id} id={g.id} className="scroll-mt-24 p-4">
            <dt className="font-mono text-sm font-semibold text-steel-100">{g.term}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-steel-300">{g.def}</dd>
          </div>
        ))}
      </dl>

      <h2
        className="mb-3 mt-10 text-lg font-semibold uppercase tracking-wide text-steel-100"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Konversi satuan
      </h2>
      <p className="mb-4 text-sm text-steel-300">
        Dokumentasi saja — konversi di kalkulator dan chat dikerjakan{" "}
        <code className="font-mono text-steel-100">lib/tools/units.ts</code>, bukan dihitung
        manual.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="stamp-label text-left">
              <th className="border-b border-panel-border pb-2 pr-4">Dari</th>
              <th className="border-b border-panel-border pb-2 pr-4">Ke</th>
              <th className="border-b border-panel-border pb-2">Faktor</th>
            </tr>
          </thead>
          <tbody className="text-steel-300">
            <tr>
              <td className="border-b border-panel-border py-2 pr-4">1 mil</td>
              <td className="border-b border-panel-border py-2 pr-4">µm</td>
              <td className="border-b border-panel-border py-2 font-mono">{MICRON_PER_MIL}</td>
            </tr>
            <tr>
              <td className="border-b border-panel-border py-2 pr-4">1 µm zinc</td>
              <td className="border-b border-panel-border py-2 pr-4">g/m²</td>
              <td className="border-b border-panel-border py-2 font-mono">
                ≈ {ZINC_DENSITY_G_CM3}
              </td>
            </tr>
            <tr>
              <td className="border-b border-panel-border py-2 pr-4">1 oz/ft²</td>
              <td className="border-b border-panel-border py-2 pr-4">g/m²</td>
              <td className="border-b border-panel-border py-2 font-mono">
                ≈ {GM2_PER_OZFT2.toFixed(0)}
              </td>
            </tr>
            <tr>
              <td className="py-2 pr-4">°F → °C</td>
              <td className="py-2 pr-4">—</td>
              <td className="py-2 font-mono">(°F − 32) × 5/9</td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
