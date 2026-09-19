import Link from "next/link";
import { Cite } from "../_components/citation";
import { G } from "../_components/glossary-link";
import { Section, Misconception } from "../_components/article-shell";

const ROWS: { cond: string; status: "Accept" | "Repair" | "Reject" | "Evaluasi"; note: string }[] = [
  { cond: "Bare spot kecil, dalam batas luas", status: "Repair", note: "ASTM A780 (3 metode) atau AS/NZS 4680 — lihat halaman repair." },
  { cond: "Bare spot besar / melebihi batas luas", status: "Reject", note: "Distrip dan regalvanize, lalu diinspeksi ulang." },
  { cond: "Dross protrusion", status: "Evaluasi", note: "Reject bila mengganggu fungsi atau keamanan pemasangan." },
  { cond: "Flux inclusion menutupi bare area", status: "Reject", note: "Harus dibersihkan; ketebalan di bawahnya wajib dicek ulang." },
  { cond: "Ash inclusion", status: "Evaluasi", note: "Umumnya dibersihkan, lalu ketebalan di bawahnya dicek." },
  { cond: "Kusam abu-abu (baja reaktif)", status: "Accept", note: "Bukan cacat bila ketebalan & adhesi memenuhi — lihat halaman pemilihan baja." },
  { cond: "Wet storage stain ringan", status: "Accept", note: "Umumnya hilang seiring pelapukan alami di udara terbuka." },
  { cond: "Wet storage stain berat", status: "Evaluasi", note: "Cek ketebalan tersisa; bersihkan bila diperlukan." },
  { cond: "Rust stain", status: "Evaluasi", note: "Sering berasal dari transfer benda lain, bukan kegagalan coating itu sendiri." },
  { cond: "Flaking / peeling", status: "Reject", note: "Menandakan coating terlalu tebal & getas, atau masalah adhesi." },
];

const STATUS_COLOR: Record<string, string> = {
  Accept: "text-zinc-blue-bright",
  Repair: "text-hazard-yellow",
  Reject: "text-kettle-red-bright",
  Evaluasi: "text-steel-300",
};

export default function InspectionArticle() {
  return (
    <>
      <Section heading="Bare spot: defek yang paling sering muncul">
        <p>
          <G id="bare-spot">Bare spot</G> adalah defek permukaan paling umum di inspeksi HDG,
          biasanya akibat surface preparation yang tidak menjangkau seluruh permukaan —
          kontaminasi cat/slag las, pasir yang menempel di hasil casting, kandungan aluminium
          berlebih di kettle, atau titik kontak alat angkat yang menghalangi zinc menempel{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/most-common-appearance-concerns-on-hdg-steel" note="Most Common Appearance Concerns on HDG Steel" />
          .
        </p>
        <p>
          ASTM A123 tidak mengizinkan bare spot dibiarkan — setiap produk harus diperbaiki
          sesuai ASTM A780 atau ditolak. Batas ukurannya di tahap sebelum surface preparation
          ulang: repair individual maksimum 1 inci (2,54 cm) di dimensi tersempit, dan total
          luas bare spot tidak boleh melebihi 0,5% dari luas permukaan yang dapat diakses atau
          36 in² per <em>short ton</em> (22.500 mm² per metric ton) — dipilih mana yang lebih
          kecil. Di atas batas itu, produk wajib distrip dan diregalvanisasi{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/ensuring-conformance-to-astm-a780" note="Ensuring Conformance to ASTM A780" />
          .
        </p>
      </Section>

      <Section heading="Ringkasan kriteria terima / tolak">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="stamp-label text-left">
                <th className="border-b border-panel-border pb-2 pr-4">Kondisi</th>
                <th className="border-b border-panel-border pb-2 pr-4">Status umum</th>
                <th className="border-b border-panel-border pb-2">Catatan</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.cond}>
                  <td className="border-b border-panel-border py-2 pr-4">{r.cond}</td>
                  <td className={`border-b border-panel-border py-2 pr-4 font-medium ${STATUS_COLOR[r.status]}`}>
                    {r.status}
                  </td>
                  <td className="border-b border-panel-border py-2 text-steel-400">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-steel-400">
          Tabel ini ringkasan umum, bukan pengganti klausul standar yang dipakai proyek —
          keputusan akhir terima/tolak ada pada inspector berwenang.
        </p>
      </Section>

      <Section heading="Metode pengukuran">
        <p>
          Magnetic thickness gauge adalah metode paling umum dan lebih disukai untuk
          compliance testing karena non-destruktif dan cepat{" "}
          <Cite org="GAA" href="https://gaa.com.au/inspection-of-hot-dip-galvanized-products/" note="Inspection of Hot Dip Galvanized Products" />
          . Metode lain: stripping/weigh (massa per luas, destruktif) dan mikroskopi
          cross-section (destruktif, paling detail). Jumlah dan distribusi titik ukur mengikuti
          klausul sampling standar yang dipakai — lihat halaman{" "}
          <Link href="/learn/specifications" className="underline decoration-dotted hover:text-steel-100">
            spesifikasi
          </Link>
          .
        </p>
      </Section>

      <Misconception>
        Coating abu-abu kusam dan wet storage stain ringan <strong>bukan otomatis cacat</strong>.
        Keduanya kondisi yang sering disalahartikan sebagai kegagalan proses, padahal
        umumnya masih memenuhi syarat penerimaan selama ketebalan dan adhesi terpenuhi. Yang
        justru selalu perlu ditindaklanjuti adalah flaking/peeling dan bare spot yang melebihi
        batas luas.
      </Misconception>
    </>
  );
}
