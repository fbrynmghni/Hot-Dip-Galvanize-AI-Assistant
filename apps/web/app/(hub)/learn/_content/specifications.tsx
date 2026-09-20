import Link from "next/link";
import astm from "@galva/engineering-config/astm-a123.v1.json";
import iso1461 from "@galva/engineering-config/iso1461.v1.json";
import asnzs4680 from "@galva/engineering-config/asnzs4680.v1.json";
import { compareStandards } from "@/lib/tools/coating-thickness/compare";
import { Cite } from "../_components/citation";
import { StdBadge } from "../_components/standard-badge";
import { Section, Misconception } from "../_components/article-shell";

function fmtRange(r: { min: number; min_incl: boolean; max: number | null; max_incl?: boolean }) {
  const lo = `${r.min_incl ? "≥" : ">"} ${r.min} mm`;
  const hi = r.max === null ? "" : ` dan ${r.max_incl ? "≤" : "<"} ${r.max} mm`;
  return lo + hi;
}

function astmRow(result: ReturnType<typeof compareStandards>) {
  const astmResult = result.astmA123 as {
    verdict?: string;
    requirement?: { coatingGrade?: number; averageMinUm?: number };
  };
  // Table 1 ASTM A123 punya sel kosong untuk sebagian kombinasi kategori/rentang
  // (mis. REINFORCING_BAR di rentang tipis) -- checkAstmA123() lalu menandai
  // verdict: "NOT_DEFINED" tanpa `requirement` sama sekali. Cek `verdict`
  // dulu (sama seperti ThicknessResultView di app/tools/result-view.tsx),
  // bukan `!requirement` -- CLAUDE.md aturan #7: sel kosong wajib tampil
  // sebagai NOT_DEFINED, bukan "undefined" hasil String(undefined) yang
  // terlihat seperti angka gagal fetch.
  if (astmResult.verdict === "NOT_DEFINED" || !astmResult.requirement) {
    return { grade: "NOT_DEFINED", avgMin: "NOT_DEFINED" };
  }
  return { grade: String(astmResult.requirement.coatingGrade), avgMin: String(astmResult.requirement.averageMinUm) };
}

function RangeTable({
  std,
  rows,
}: {
  std: "ISO" | "AS/NZS";
  rows: { local_um: number; mean_um: number; min: number; min_incl: boolean; max: number | null; max_incl?: boolean }[];
}) {
  return (
    <div>
      <p className="stamp-label mb-2">
        <StdBadge std={std} /> {std === "ISO" ? "ISO 1461" : "AS/NZS 4680"}
      </p>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-steel-400">
            <th className="border-b border-panel-border pb-1.5 pr-2">Tebal baja</th>
            <th className="border-b border-panel-border pb-1.5 pr-2">Local</th>
            <th className="border-b border-panel-border pb-1.5">Mean</th>
          </tr>
        </thead>
        <tbody>
          {[...rows].reverse().map((r) => (
            <tr key={fmtRange(r)}>
              <td className="border-b border-panel-border py-1.5 pr-2">{fmtRange(r)}</td>
              <td className="border-b border-panel-border py-1.5 pr-2 font-mono">{r.local_um} µm</td>
              <td className="border-b border-panel-border py-1.5 font-mono">{r.mean_um} µm</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SpecificationsArticle() {
  // Contoh dari CLAUDE.md: baja 10 mm, dua kategori material ASTM berbeda.
  const example = compareStandards({ steelThicknessMm: 10, materialCategory: "STRUCTURAL_SHAPES" });
  const examplePlate = compareStandards({ steelThicknessMm: 10, materialCategory: "PLATE" });

  return (
    <>
      <Section heading="Satu produk, tiga jawaban">
        <p>
          <StdBadge std="ASTM" /> (Amerika, dirawat AGA), <StdBadge std="ISO" /> (internasional),
          dan <StdBadge std="AS/NZS" /> (Australia/NZ, dirawat GAA) sama-sama mengatur
          ketebalan minimum coating HDG — tapi dengan struktur tabel dan kategori yang berbeda.
          Angka dari standar berbeda <strong>tidak pernah</strong> dicampur di satu tabel tanpa
          label, dan setiap kalkulator di halaman ini selalu menyebut standar mana yang dipakai.
        </p>
        <p>
          ASTM A123/A123M biasanya memberi kualitas akhir yang setara atau melebihi ISO 1461,
          tapi keduanya berbeda cukup jauh dalam metode inspeksi dan dokumentasi — dan syarat
          ketebalan untuk kawat (wire) pada ASTM tidak selalu memenuhi ambang ISO{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/iso-1461-and-astm-a123" note="ISO 1461 vs. ASTM A123" />
          .
        </p>
      </Section>

      <Section heading="Contoh: baja 10 mm, dua kategori ASTM berbeda">
        <p>
          Hasil di bawah ini dihitung langsung oleh tool <code className="font-mono text-steel-100">compareStandards</code>{" "}
          dari config saat ini — bukan diketik manual. Baja 10 mm sebagai{" "}
          <em>structural shapes</em> (mis. rolled beam) dan sebagai <em>plate</em> jatuh di
          rentang tebal yang sama di Table 1 ASTM A123, tapi grade yang disyaratkan berbeda:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="stamp-label text-left">
                <th className="border-b border-panel-border pb-2 pr-4">Kategori (ASTM)</th>
                <th className="border-b border-panel-border pb-2 pr-4">Grade disyaratkan</th>
                <th className="border-b border-panel-border pb-2">Rata-rata minimum</th>
              </tr>
            </thead>
            <tbody>
              {[["Structural shapes", example] as const, ["Plate", examplePlate] as const].map(([label, result], i) => {
                const { grade, avgMin } = astmRow(result);
                const cellClass = i === 0 ? "border-b border-panel-border py-2" : "py-2";
                return (
                  <tr key={label}>
                    <td className={`${cellClass} pr-4`}>{label}</td>
                    <td className={`${cellClass} pr-4 font-mono`}>{grade}</td>
                    <td className={`${cellClass} font-mono`}>{avgMin} µm</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p>
          Rata-rata terukur 90 µm karena itu <strong>lolos</strong> sebagai plate,{" "}
          <strong>tidak lolos</strong> sebagai structural shapes — meski keduanya sama-sama baja
          10 mm dan sama-sama diuji terhadap ASTM A123. Coba kombinasi lain di{" "}
          <Link href="/tools" className="underline decoration-dotted hover:text-steel-100">
            kalkulator Coating thickness
          </Link>
          .
        </p>
      </Section>

      <Section heading="Tabel grade ASTM A123 (Table 1, ringkas)">
        <p>
          Grade dipilih dari rentang tebal baja terukur dan kategori material (7 kategori) —
          bukan langsung dari ketebalan baja saja. Nilai berikut dibaca langsung dari config{" "}
          <code className="font-mono text-steel-100">astm-a123.v1.json</code>.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="stamp-label text-left">
                <th className="border-b border-panel-border pb-2 pr-4">Grade</th>
                <th className="border-b border-panel-border pb-2 pr-4">µm</th>
                <th className="border-b border-panel-border pb-2">mils</th>
              </tr>
            </thead>
            <tbody>
              {astm.grades.map((g) => (
                <tr key={g}>
                  <td className="border-b border-panel-border py-1.5 pr-4 font-mono text-steel-100">{g}</td>
                  <td className="border-b border-panel-border py-1.5 pr-4 font-mono">
                    {astm.grade_table[String(g) as keyof typeof astm.grade_table].um}
                  </td>
                  <td className="border-b border-panel-border py-1.5 font-mono">
                    {astm.grade_table[String(g) as keyof typeof astm.grade_table].mils}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section heading="ISO 1461 vs AS/NZS 4680 — batas 1,5 mm berbeda arah">
        <p>
          ISO 1461 dan AS/NZS 4680 memakai struktur tabel yang mirip (local minimum & mean
          minimum per rentang tebal baja), tapi <strong>titik batas 1,5 mm diperlakukan
          berbeda arah</strong> antara keduanya — salah satu alasan kenapa keduanya disimpan
          sebagai config terpisah, tidak digabung.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <RangeTable std="ISO" rows={iso1461.rows} />
          <RangeTable std="AS/NZS" rows={asnzs4680.rows} />
        </div>
        <p className="text-xs text-hazard-yellow">
          Titik batas tepat 1,5 mm di ISO 1461 masih ditandai <code>unconfirmed</code> di
          config — dua sumber terbuka tidak sepenuhnya sepakat arah pembulatannya. Untuk
          artikel tepat di batas ini, konfirmasi ke galvanizer/inspector sebelum
          menyimpulkan grade.
        </p>
      </Section>

      <Misconception>
        ISO 1461 dan AS/NZS 4680 <strong>bukan versi identik</strong> dari satu standar yang
        sama walau strukturnya mirip. Keduanya diverifikasi dan disimpan terpisah karena
        titik batas tertentu (seperti 1,5 mm di atas) bisa memberi grade berbeda.
      </Misconception>
    </>
  );
}
