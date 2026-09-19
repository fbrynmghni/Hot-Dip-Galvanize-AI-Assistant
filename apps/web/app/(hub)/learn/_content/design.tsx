import Link from "next/link";
import { Cite } from "../_components/citation";
import { G } from "../_components/glossary-link";
import { Section, Misconception, SafetyNote } from "../_components/article-shell";

export default function DesignArticle() {
  return (
    <>
      <SafetyNote>
        Rongga tertutup tanpa <G id="venting">vent</G> dapat <strong>meledak</strong> di
        kettle — udara dan larutan proses yang terjebak mengembang jadi uap saat menyentuh
        zinc cair ±450°C, dengan lonjakan tekanan yang bisa mencapai{" "}
        <strong>3.600 psi (25 MPa)</strong> dan merobek fabrikasi{" "}
        <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/required-vent-drain-holes-for-hollow-structural-sections-handrail-tubing" note="Required Vent & Drain Holes for Hollow Structural Sections & Handrail Tubing" />
        . Ini isu keselamatan kerja di plant, bukan sekadar isu kualitas coating.
      </SafetyNote>

      <Section heading="Venting & drainage">
        <p>
          Vent dan drain wajib ada di hollow section, tangki, pipa, dan rangka tertutup lain.
          Fungsinya dua arah: udara dan uap keluar, sementara larutan proses dan zinc cair bisa
          masuk-keluar tanpa terjebak{" "}
          <Cite org="AGA" href="https://galvanizeit.org/design-and-fabrication/design-considerations/venting-and-drainage" note="Venting & Drainage — Design Considerations" />
          . Karena baja dicelup dan ditarik miring, posisi lubang idealnya di sudut diagonal:
          satu di titik tertinggi, satu di titik terendah saat proses pencelupan.
        </p>
        <p>
          Desain terbaik untuk hollow section adalah membiarkan kedua ujungnya tetap terbuka.
          Bila itu tidak memungkinkan, GAA merekomendasikan minimum satu lubang vent dan satu
          drain, masing-masing berdiameter setara <strong>25% dari panjang diagonal</strong>{" "}
          penampang (atau beberapa lubang dengan luas total setara), diposisikan sedekat
          mungkin ke titik tertinggi/terendah — bukan di tengah penampang{" "}
          <Cite org="GAA" href="https://gaa.com.au/venting-draining-guide/" note="Venting & Draining Guide" />
          . ASTM A385 memuat aturan sejenis untuk konteks ASTM/AGA; sebelum finalisasi gambar
          kerja, ukuran dan posisi lubang tetap wajib dicek ke edisi standar dan/atau
          dikonsultasikan ke galvanizer yang akan mengerjakan.
        </p>
      </Section>

      <Section heading="Distorsi & warpage">
        <p>
          Panduan mencegah distorsi selama HDG diatur di <strong>ASTM A384</strong>, dan
          berlaku sejak tahap desain — bukan hanya saat fabrikasi{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/minimizing-the-risk-of-warpage-and-distortion" note="Minimizing the Risk of Warpage and Distortion" />
          . Beberapa prinsip praktis:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Hindari kombinasi tebal–tipis ekstrem dalam satu assembly.</li>
          <li>Utamakan desain simetris untuk mengurangi residual stress dari pengelasan.</li>
          <li>
            Tekuk pada radius sebesar mungkin, dan kurangi proses cold work (punching,
            rolling, riveting, bending, straightening) yang tidak perlu.
          </li>
          <li>
            Bila cold work berat atau radius tekuk kecil tidak terhindarkan, stress-relief
            mengikuti panduan ASTM A143 Section 6.
          </li>
        </ul>
      </Section>

      <Section heading="Pengelasan">
        <p>
          Slag las harus dibersihkan total sebelum galvanis — sisa slag tidak hilang di
          degreasing/pickling dan akan menjadi titik <G id="bare-spot">bare spot</G>. Hindari
          anti-spatter berbasis silikon karena residunya juga tidak hilang di larutan proses.
          Komposisi weld metal (umumnya Si tinggi) bisa membuat area bekas las tumbuh coating
          dengan ketebalan dan tampilan berbeda dari base metal di sekitarnya — lihat halaman{" "}
          <Link href="/learn/steel-selection" className="underline decoration-dotted hover:text-steel-100">
            pemilihan baja
          </Link>
          .
        </p>
      </Section>

      <Section heading="Ukuran kettle & masking">
        <p>
          Dimensi kettle galvanizer perlu dicek di awal desain. Item yang lebih panjang dari
          kettle memerlukan <em>progressive</em>/<em>double dipping</em> — dengan konsekuensi
          pada tampilan (garis batas celup ganda) dan risiko distorsi tambahan.
        </p>
        <p>
          <strong><G id="masking">Masking</G></strong> — area yang tidak boleh terlapis zinc,
          misalnya faying surface slip-critical tertentu atau ulir yang akan di-tap — dirancang
          dan dikomunikasikan sejak gambar kerja, bukan diputuskan di plant.
        </p>
      </Section>

      <Section heading="Isu lain yang sering terlewat">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Dissimilar metals</strong> — kontak langsung dengan tembaga, kuningan, atau
            stainless steel di lingkungan basah memicu galvanic corrosion yang menyerang zinc;
            perlu isolasi fisik di titik kontak.
          </li>
          <li>
            <strong>Fastener</strong> — baut HDG butuh mur yang di-<G id="overtapping">overtap</G>{" "}
            agar tetap terpasang setelah ulir bertambah tebal; komponen kecil umumnya
            di-<G id="centrifuging">sentrifugasi</G> untuk membuang zinc berlebih sebelum
            memadat.
          </li>
        </ul>
      </Section>

      <Misconception>
        Vent hole bukan detail kosmetik yang bisa dihilangkan untuk menjaga tampilan bersih.
        Tanpa vent yang memadai, risikonya bukan cuma coating jelek — melainkan ledakan di
        kettle yang membahayakan pekerja galvanizer.
      </Misconception>
    </>
  );
}
