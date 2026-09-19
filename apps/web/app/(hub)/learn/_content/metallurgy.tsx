import Link from "next/link";
import { Cite } from "../_components/citation";
import { G } from "../_components/glossary-link";
import { Section, Misconception } from "../_components/article-shell";

const LAYERS = [
  { name: "Eta (η)", fe: "~0%", char: "Zinc hampir murni, paling luar, ulet, memberi kilap." },
  { name: "Zeta (ζ)", fe: "~6%", char: "FeZn13, kristal kolumnar." },
  { name: "Delta (δ)", fe: "~10%", char: "FeZn7 / FeZn10, kompak." },
  { name: "Gamma (Γ)", fe: "~25%", char: "Fe3Zn10, sangat tipis, menempel langsung ke baja." },
];

export default function MetallurgyArticle() {
  return (
    <>
      <Section heading="Empat lapisan, satu ikatan metalurgi">
        <p>
          Saat baja dicelup ke <G id="kettle">kettle</G>, panas zinc cair mendorong atom besi
          di permukaan baja berdifusi keluar dan bereaksi dengan zinc, membentuk deretan{" "}
          <G id="intermetallic-layer">lapisan intermetalik</G> Fe–Zn yang tersusun dari dasar
          ke permukaan: Gamma, Delta, Zeta, lalu lapisan Eta berupa zinc yang relatif murni di
          paling luar{" "}
          <Cite org="AGA" href="https://galvanizeit.org/uploads/publications/Zinc_Coatings.pdf" note="Zinc Coatings" />
          .
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="stamp-label text-left">
                <th className="border-b border-panel-border pb-2 pr-4">Lapisan</th>
                <th className="border-b border-panel-border pb-2 pr-4">Kandungan Fe (±)</th>
                <th className="border-b border-panel-border pb-2">Karakter</th>
              </tr>
            </thead>
            <tbody>
              {LAYERS.map((l) => (
                <tr key={l.name}>
                  <td className="border-b border-panel-border py-2 pr-4 font-medium text-steel-100">{l.name}</td>
                  <td className="border-b border-panel-border py-2 pr-4 font-mono">{l.fe}</td>
                  <td className="border-b border-panel-border py-2">{l.char}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-steel-400">
          Komposisi nominal: gamma ≈75% Zn–25% Fe, delta ≈90% Zn–10% Fe, zeta ≈94% Zn–6% Fe{" "}
          <Cite org="AGA" href="https://galvanizeit.org/uploads/publications/Zinc_Coatings.pdf" note="Zinc Coatings" />. Angka
          persis bervariasi antar sumber literatur metalurgi — dipakai di sini sebagai orde
          besaran, bukan nilai kontrol proses.
        </p>
      </Section>

      <Section heading="Kenapa ini penting secara praktis">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Lapisan Gamma, Delta, dan Zeta <strong>lebih keras dari baja dasar</strong> dan
            terikat kuat padanya (AGA mencatat kekuatan ikatan sekitar 3.600 psi), memberi
            ketahanan abrasi dan impact yang tinggi{" "}
            <Cite org="AGA" href="https://galvanizeit.org/uploads/publications/Zinc_Coatings.pdf" note="Zinc Coatings" />
            .
          </li>
          <li>
            Karena terbentuk lewat reaksi kimia — bukan menempel secara mekanis seperti cat —
            coating HDG punya adhesi yang jauh lebih tinggi daripada sistem pelapisan lain.
          </li>
          <li>
            <strong><G id="cathodic-protection">Cathodic protection</G></strong>: zinc bersifat
            anodik terhadap baja, sehingga goresan kecil pada coating tetap terlindungi karena
            zinc di sekitarnya berkorosi lebih dulu.
          </li>
          <li>
            <strong>Barrier protection</strong>: seiring waktu, permukaan zinc membentuk{" "}
            <G id="patina">patina</G> (zinc oxide → zinc hydroxide → zinc carbonate) yang
            memperlambat laju korosi lebih lanjut.
          </li>
          <li>
            Pertumbuhan lapisan alloy cepat pada menit-menit pertama pencelupan, lalu melambat
            drastis — struktur dan ketebalan relatif antar lapisan punya pengaruh kecil ke umur
            proteksi; yang menentukan umur proteksi adalah{" "}
            <strong>ketebalan total coating</strong>{" "}
            <Cite org="GAA" href="https://designmanual.gaa.com.au/index.php/process/metallurgy-of-galvanizing/" note="Metallurgy of Galvanizing — After Fabrication Design Manual" />
            .
          </li>
        </ul>
      </Section>

      <Misconception>
        Lapisan yang lebih tebal (misalnya karena baja reaktif, lihat halaman{" "}
        <Link href="/learn/steel-selection" className="underline decoration-dotted hover:text-steel-100">
          pemilihan baja
        </Link>
        ) bukan tanda proses yang buruk. Selama coating utuh dan memenuhi syarat ketebalan
        minimum standar yang dipakai, umur proteksinya sebanding atau lebih panjang — karena
        umur proteksi sebanding dengan ketebalan total, bukan proporsi tiap lapisan.
      </Misconception>
    </>
  );
}
