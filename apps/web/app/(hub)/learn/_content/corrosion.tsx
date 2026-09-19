import zincRates from "@galva/engineering-config/iso9223-zinc.v1.json";
import Link from "next/link";
import { Cite } from "../_components/citation";
import { G } from "../_components/glossary-link";
import { Section, Misconception } from "../_components/article-shell";

const CAT_DESC: Record<string, string> = {
  C1: "Indoor terkontrol iklim — laju korosi sangat rendah.",
  C2: "Suburban / rural kering — laju korosi rendah.",
  C3: "Urban / industri ringan, marine sedang — laju korosi menengah.",
  C4: "Industri / marine — laju korosi tinggi.",
  C5: "Industri berat, sangat lembap, atau dekat pantai — laju korosi sangat tinggi.",
  CX: "Ekstrem — pesisir laut lepas atau paparan bahan kimia agresif.",
};

export default function CorrosionArticle() {
  return (
    <>
      <Section heading="Dua mekanisme proteksi sekaligus">
        <p>
          Zinc melindungi baja lewat dua mekanisme yang bekerja bersamaan. Pertama,{" "}
          <strong>barrier protection</strong>: permukaan zinc bereaksi dengan udara dan
          kelembapan membentuk <G id="patina">patina</G> (zinc oxide → zinc hydroxide → zinc
          carbonate) yang relatif stabil dan memperlambat laju korosi lebih lanjut. Kedua,{" "}
          <strong><G id="cathodic-protection">sacrificial / cathodic protection</G></strong>:
          karena zinc lebih anodik daripada baja, saat ada goresan yang menyingkap baja di
          bawahnya, zinc di sekitar goresan berkorosi lebih dulu dan tetap melindungi baja —
          sesuatu yang tidak dimiliki cat biasa.
        </p>
      </Section>

      <Section heading="Kategori korosivitas ISO 9223 (C1–CX)">
        <p>
          Klasifikasi internasional ISO 9223 membagi lingkungan atmosferik jadi enam kategori
          berdasarkan laju korosi zinc tahun pertama, dari indoor terkontrol iklim (C1) sampai
          lingkungan ekstrem seperti pesisir laut lepas (CX){" "}
          <Cite org="GAA" href="https://gaa.com.au/2024/06/07/corrosivity-in-the-australian-atmosphere/" note="Corrosivity in the Australian Atmosphere" />
          . Di lapangan, kategori praktis lain yang juga sering dipakai adalah pembagian
          industrial / marine tropis / marine temperate / suburban / rural — dengan industrial
          sebagai yang paling agresif karena kandungan sulfida dan fosfat yang mempercepat
          konsumsi zinc, dan rural sebagai yang paling ringan{" "}
          <Cite org="AGA" href="https://galvanizeit.org/hot-dip-galvanizing/how-long-does-hdg-last/in-the-atmosphere" note="Atmospheric Corrosion Performance of Hot-Dip Galvanized Steel" />
          .
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="stamp-label text-left">
                <th className="border-b border-panel-border pb-2 pr-4">Kategori</th>
                <th className="border-b border-panel-border pb-2 pr-4">Laju korosi zinc (µm/tahun)</th>
                <th className="border-b border-panel-border pb-2">Gambaran lingkungan</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(zincRates.rates).map(([cat, range]) => (
                <tr key={cat}>
                  <td className="border-b border-panel-border py-2 pr-4 font-mono text-steel-100">{cat}</td>
                  <td className="border-b border-panel-border py-2 pr-4 font-mono">
                    {range[0]}–{range[1]}
                  </td>
                  <td className="border-b border-panel-border py-2 text-steel-400">{CAT_DESC[cat]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {zincRates.unverified && (
          <p className="text-xs text-hazard-yellow">
            Config <code>unverified</code> — rentang di atas dari{" "}
            <code className="font-mono">iso9223-zinc.v1.json</code>, belum diverifikasi ke edisi
            ISO 9223 asli.
          </p>
        )}
      </Section>

      <Section heading="Kenapa konsumsi linear adalah penyederhanaan">
        <p>
          Menghitung umur layanan dengan membagi ketebalan coating dengan laju korosi tahunan
          (linear) adalah pendekatan yang disederhanakan. AGA memakai definisi{" "}
          <G id="time-to-first-maintenance">time to first maintenance</G> — waktu sampai sekitar
          5% permukaan baja dasar mulai berkarat — yang memberi hasil berbeda dari model linear
          murni, karena patina yang terbentuk seiring waktu juga ikut memperlambat laju korosi{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/estimating-the-life-of-hot-dip-galvanized-coatings" note="Estimating the Life of Hot-Dip Galvanized Coatings" />
          . Perhitungan estimasi umur layanan dari ketebalan + kategori korosivitas dibahas
          lebih lanjut di halaman{" "}
          <Link href="/learn/durability" className="underline decoration-dotted hover:text-steel-100">
            durability &amp; life-cycle cost
          </Link>
          .
        </p>
      </Section>

      <Misconception>
        Goresan kecil pada coating HDG <strong>bukan otomatis titik awal karat</strong> seperti
        pada cat biasa. Selama area di sekitarnya masih dilapisi zinc yang cukup tebal,
        sacrificial protection akan melindungi baja yang tersingkap sampai zinc di
        sekitarnya habis.
      </Misconception>
    </>
  );
}
