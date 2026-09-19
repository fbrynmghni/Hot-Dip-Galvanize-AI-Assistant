import Link from "next/link";
import { estimateLife } from "@/lib/tools/durability";
import { Cite } from "../_components/citation";
import { G } from "../_components/glossary-link";
import { Section, Misconception } from "../_components/article-shell";

export default function DurabilityArticle() {
  const example = estimateLife({ coatingUm: 85, category: "C3" }) as {
    yearsRange: { worst: number; best: number | string };
  };

  return (
    <>
      <Section heading="Dari ketebalan ke estimasi umur layanan">
        <p>
          Umur layanan HDG bukan angka tunggal — bergantung pada ketebalan coating dan
          seberapa korosif lingkungan pemasangannya (lihat kategori C1–CX di halaman{" "}
          <Link href="/learn/corrosion" className="underline decoration-dotted hover:text-steel-100">
            korosi
          </Link>
          ). Sebagai gambaran, hot-dip galvanized structural steel setebal lebih dari ¼ inci
          bisa memberi 72–73 tahun{" "}
          <G id="time-to-first-maintenance">time to first maintenance</G> bahkan di lingkungan
          industri paling korosif sekalipun{" "}
          <Cite org="AGA" href="https://galvanizeit.org/hot-dip-galvanizing/how-long-does-hdg-last/in-the-atmosphere" note="Atmospheric Corrosion Performance of Hot-Dip Galvanized Steel" />
          .
        </p>
        <p>
          Contoh perhitungan (dihitung tool <code className="font-mono text-steel-100">estimateLife</code>{" "}
          dari config saat ini, bukan diketik manual): coating 85 µm di kategori C3 memberi
          estimasi{" "}
          <strong>
            {example.yearsRange.worst}–{example.yearsRange.best}
          </strong>{" "}
          tahun sebelum konsumsi zinc penuh. Coba kombinasi lain di{" "}
          <Link href="/tools" className="underline decoration-dotted hover:text-steel-100">
            kalkulator Durability estimate
          </Link>
          .
        </p>
      </Section>

      <Section heading="Kenapa ini masih estimasi kasar">
        <p>
          Model linear (ketebalan ÷ laju korosi tahunan) adalah penyederhanaan — laju korosi
          zinc sebenarnya melambat seiring <G id="patina">patina</G> yang terbentuk, dan sangat
          dipengaruhi faktor lokal: sheltering dari air hujan, jarak dari laut, dan paparan
          bahan kimia spesifik. Untuk estimasi yang mempertimbangkan faktor-faktor ini, AGA
          menyediakan Zinc Coating Life Predictor & Life-Cycle Cost Calculator, sementara GAA
          menyediakan Durability of Galvanizing Estimator yang menginterpolasi AS 4312 dan
          AS/NZS 2312.2{" "}
          <Cite org="GAA" href="https://gaa.com.au/durability-of-galvanizing-estimator/" note="Durability of Galvanizing Estimator" />
          . GalvaAI merujuk kalkulator resmi ini untuk keputusan proyek nyata, bukan
          menggantikannya.
        </p>
      </Section>

      <Section heading="Life-cycle cost: kenapa biaya awal sering jadi biaya total">
        <p>
          Karena HDG umumnya bebas perawatan selama 70 tahun atau lebih di sebagian besar
          lingkungan, biaya awal galvanisasi kerap <strong>menjadi</strong> biaya total selama
          umur proyek — tidak ada siklus re-coating berulang seperti sistem cat saja. AGA
          mencatat HDG bisa 2–6 kali lebih ekonomis dibanding sistem proteksi korosi lain bila
          dihitung sepanjang umur proyek, bukan hanya biaya pemasangan awal{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/life-cycle-cost-analysis" note="Life-Cycle Cost Analysis" />
          .
        </p>
      </Section>

      <Misconception>
        Harga per kilogram HDG yang lebih tinggi dari cat di awal proyek{" "}
        <strong>bukan berarti lebih mahal</strong> dalam jangka panjang. Perbandingan yang adil
        selalu life-cycle cost — total biaya termasuk seluruh siklus perawatan/re-coating
        selama umur proyek — bukan hanya biaya pemasangan awal.
      </Misconception>
    </>
  );
}
