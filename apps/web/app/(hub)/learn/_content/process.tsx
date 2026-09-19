import Link from "next/link";
import { Cite } from "../_components/citation";
import { G } from "../_components/glossary-link";
import { Section, Misconception } from "../_components/article-shell";

const STEPS = [
  { n: "1", title: "Degreasing", desc: "Larutan alkali/asam ringan hangat menghilangkan minyak, oli, dan tanda cat dari permukaan baja." },
  { n: "2", title: "Rinsing", desc: "Bilas air untuk membuang sisa larutan degreasing sebelum masuk pickling." },
  { n: "3", title: "Pickling", desc: "HCl encer suhu ruang (paling umum) atau H2SO4 dipanaskan menghilangkan mill scale dan karat." },
  { n: "4", title: "Rinsing", desc: "Bilas kedua sebelum fluxing." },
  { n: "5", title: "Fluxing", desc: "Larutan zinc ammonium chloride (±50–80°C) mencegah re-oksidasi dan membantu wetting zinc ke permukaan baja." },
  { n: "6", title: "Drying / preheat", desc: "Baja dikeringkan sebelum dicelup agar tidak membawa air ke kettle." },
  { n: "7", title: "Galvanizing kettle", desc: "Perendaman penuh dalam zinc cair ±445–455°C — di sinilah reaksi metalurgi Fe–Zn membentuk coating." },
  { n: "8", title: "Withdrawal & cooling", desc: "Ditarik terkendali, kelebihan zinc dibuang lewat drainase/sentrifugasi, lalu didinginkan (quench atau larutan passivasi)." },
  { n: "9", title: "Inspection", desc: "Ketebalan, visual, dan adhesi diperiksa — dressing atau repair dilakukan bila perlu." },
];

export default function ProcessArticle() {
  return (
    <>
      <Section heading="Sembilan tahap, dua kali bilas">
        <p>
          Proses batch HDG sering diringkas jadi tiga langkah besar — surface preparation,
          pencelupan, inspeksi <Cite org="AGA" href="https://galvanizeit.org/hot-dip-galvanizing/hdg-process" note="Hot-Dip Galvanizing Process" />
          — tapi di lapangan surface preparation sendiri terdiri dari beberapa bak larutan
          berurutan. Urutan di bawah ini yang dipakai galvanizer batch pada umumnya.
        </p>
        <ol className="space-y-3">
          {STEPS.map((s) => (
            <li key={s.n} className="panel flex gap-3 p-3">
              <span
                className="stamp-label flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-panel-border text-steel-100"
                aria-hidden
              >
                {s.n}
              </span>
              <div>
                <p className="font-semibold text-steel-100">{s.title}</p>
                <p className="mt-0.5 text-steel-300">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <p>
          Degreasing dan pickling dijalankan hangat/suhu ruang sebelum baja masuk{" "}
          <G id="flux">flux</G>; galvanizer Australia umumnya memakai degreaser NaOH ±70–90°C
          dan flux ±50–70°C, sementara kettle dijaga di rentang ±445–465°C{" "}
          <Cite org="GAA" href="https://designmanual.gaa.com.au/index.php/process/the-galvanizing-process/" note="The Galvanizing Process — After Fabrication Design Manual" />
          . Kimia bath zinc sendiri mengacu ASTM B6 (minimum 98% zinc murni){" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/surface-preparation-prior-to-galvanizing" note="Surface Preparation Prior to Galvanizing" />
          .
        </p>
      </Section>

      <Section heading="Kenapa surface preparation adalah penyebab #1 cacat">
        <p>
          Zinc tidak bereaksi dengan permukaan yang tidak bersih — hasilnya{" "}
          <G id="bare-spot">bare spot</G>. Cat, weld slag, dan anti-spatter berbasis silikon{" "}
          <strong>tidak hilang</strong> di degreasing maupun pickling; ketiganya harus
          dihilangkan secara mekanis (blasting atau grinding) oleh fabricator sebelum item
          dikirim ke galvanizer.
        </p>
        <p>
          Beberapa kegagalan proses yang umum ditemui di plant:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Over-pickling</strong> — waktu pickling berlebih membuat permukaan kasar
            dan menaikkan risiko hydrogen pickup pada baja berkekuatan tinggi.
          </li>
          <li>
            <strong><G id="flux">Flux</G> terkontaminasi besi</strong> — meningkatkan{" "}
            <G id="dross">dross</G>, menaikkan konsumsi zinc, dan menghasilkan{" "}
            <G id="ash">ash</G> berlebih di permukaan bath.
          </li>
          <li>
            <strong>Immersion time</strong> umumnya hanya beberapa menit — lebih lama tidak
            selalu berarti coating lebih baik, terutama pada baja reaktif di mana ketebalan
            tumbuh hampir linear terhadap waktu, bukan melambat.
          </li>
        </ul>
      </Section>

      <Misconception>
        Merendam lebih lama <strong>bukan</strong> cara membuat coating lebih tebal dan lebih
        awet secara terkendali. Pada baja reaktif (lihat halaman{" "}
        <Link href="/learn/steel-selection" className="underline decoration-dotted hover:text-steel-100">
          pemilihan baja
        </Link>
        ), pertumbuhan lapisan intermetalik hampir linear terhadap waktu celup — hasilnya
        justru coating tebal, kusam, dan lebih rawan getas, bukan lebih baik.
      </Misconception>
    </>
  );
}
