import Link from "next/link";
import { Cite } from "../_components/citation";
import { G } from "../_components/glossary-link";
import { Section, Misconception } from "../_components/article-shell";

const METHODS = [
  { name: "Zinc-rich paint", desc: "Metode paling cepat dan paling umum dipakai untuk perbaikan di plant maupun di lapangan." },
  { name: "Zinc-based solder", desc: "Zinc dilelehkan dan diaplikasikan langsung ke area rusak, mendekati sifat coating asli." },
  { name: "Zinc metallizing (thermal spray)", desc: "Zinc disemprotkan panas ke permukaan yang sudah dibersihkan — cocok untuk area lebih luas." },
];

export default function RepairArticle() {
  return (
    <>
      <Section heading="Tiga metode yang diakui ASTM A780">
        <p>
          <strong>ASTM A780</strong> (<em>Practice for Repair of Damaged and Uncoated Areas of
          Hot-Dip Galvanized Coatings</em>) mengakui tiga metode touch-up: zinc-based solder,
          zinc-rich paint, atau zinc-spray (metallizing){" "}
          <Cite org="AGA" href="https://galvanizeit.org/designing-for-hot-dip-galvanizing/inspection/touch-up-and-repair" note="Touch-Up and Repair" />
          . Untuk konteks AS/NZS, GAA merekomendasikan repair mengikuti AS/NZS 4680, dengan dua
          metode praktis yang paling umum: zinc-rich epoxy paint untuk repair cepat, atau zinc
          metal spraying (setelah grit blasting Class 3) yang ditutup dengan seal coat aluminium
          vinyl untuk area yang lebih luas{" "}
          <Cite org="GAA" href="https://gaa.com.au/repair-hot-dip-galvanizing/" note="Repairing Hot Dip Galvanizing" />
          .
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {METHODS.map((m) => (
            <div key={m.name} className="panel p-3">
              <p className="font-medium text-steel-100">{m.name}</p>
              <p className="mt-1 text-sm text-steel-300">{m.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section heading="Ketebalan & luas repair">
        <p>
          Material repair harus diaplikasikan dengan ketebalan minimum{" "}
          <strong>2,0 mils (50,8 µm)</strong> untuk satu lapis, mengikuti syarat lingkungan
          aplikasi dari produsen material tersebut{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/ensuring-conformance-to-astm-a780" note="Ensuring Conformance to ASTM A780" />
          . Ketebalan final area repair umumnya disyaratkan lebih tebal dari coating di
          sekitarnya, dan batas luas total repair yang masih boleh dikerjakan di plant
          dijelaskan di halaman{" "}
          <Link href="/learn/inspection" className="underline decoration-dotted hover:text-steel-100">
            inspeksi
          </Link>
          .
        </p>
      </Section>

      <Section heading="Repair di plant vs. repair di lapangan">
        <p>
          Batas luas 0,5% permukaan / 36 in² per <em>short ton</em> berlaku untuk repair
          <strong> sebelum</strong> produk meninggalkan galvanizer (masih dalam kendali
          spesifikasi produk galvanis). Untuk kerusakan yang terjadi{" "}
          <strong>setelah</strong> produk terpasang di lapangan — misalnya akibat pengelasan
          ulang atau benturan saat instalasi — ASTM tidak menetapkan batas ukuran; area
          seberapapun besarnya tetap bisa di-touch-up selama metode dan ketebalannya mengikuti
          A780{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/ensuring-conformance-to-astm-a780" note="Ensuring Conformance to ASTM A780" />
          .
        </p>
      </Section>

      <Misconception>
        Repair yang sah secara standar <strong>bukan tanda proses galvanis yang gagal</strong>.
        ASTM A780 dan AS/NZS 4680 sendiri mengakui bahwa <G id="bare-spot">bare spot</G> kecil adalah hal yang wajar
        terjadi, dan menyediakan jalur perbaikan resmi selama luasnya dalam batas serta
        metodenya sesuai. Yang jadi masalah adalah bare spot yang melebihi batas atau
        diperbaiki dengan metode di luar standar.
      </Misconception>
    </>
  );
}
