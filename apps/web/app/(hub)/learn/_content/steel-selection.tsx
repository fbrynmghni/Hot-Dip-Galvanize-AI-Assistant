import sandelin from "@galva/engineering-config/sandelin-reactivity.v1.json";
import Link from "next/link";
import { Cite } from "../_components/citation";
import { G } from "../_components/glossary-link";
import { Section, Misconception, SafetyNote } from "../_components/article-shell";

const ZONE_LABEL: Record<string, string> = {
  LOW: "Low reactivity",
  SANDELIN: "Sandelin range",
  MODERATE: "Moderate / terkendali",
  HIGH: "High reactivity",
};

// Batas bawah suatu zona adalah batas atas zona sebelumnya; inklusif/eksklusifnya
// mengikuti max_incl zona sebelumnya (sel kosong/null berarti tak terbatas ke atas).
function zoneRangeLabel(i: number) {
  const zones = sandelin.zones;
  if (i === 0) {
    const hiOp = zones[0].max_incl ? "≤" : "<";
    return `${hiOp} ${zones[0].max_si_eq}%`;
  }
  const prev = zones[i - 1];
  const cur = zones[i];
  const loOp = prev.max_incl ? ">" : "≥";
  if (cur.max_si_eq === null) return `${loOp} ${prev.max_si_eq}%`;
  const hiOp = cur.max_incl ? "≤" : "<";
  return `${loOp} ${prev.max_si_eq}% dan ${hiOp} ${cur.max_si_eq}%`;
}

export default function SteelSelectionArticle() {
  return (
    <>
      <Section heading="Silikon & fosfor mengubah kimia reaksi, bukan cuma tampilan">
        <p>
          Kandungan <strong>Silikon (Si)</strong> dan <strong>Fosfor (P)</strong> pada baja
          sangat memengaruhi seberapa cepat lapisan intermetalik Fe–Zn tumbuh saat pencelupan.
          AGA merekomendasikan komposisi Si di bawah 0,04% atau di rentang 0,15–0,22%; baja di
          luar kedua rentang itu disebut <em>reactive steel</em> dan cenderung membentuk
          coating yang jauh lebih tebal dari rata-rata{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/silicon-content-of-steel" note="Silicon Content of Steel" />
          . Fenomena lonjakan reaktivitas pada rentang tertentu ini dikenal sebagai{" "}
          <G id="sandelin-effect">Sandelin effect</G>, diambil dari nama metalurgis yang
          pertama mendokumentasikannya.
        </p>
        <p>
          Fosfor memperkuat efek yang sama dengan silikon, karena itu proyek sering memakai
          indikator gabungan <strong>Si + 2,5 × P</strong> (koefisien fosfor tercantum di
          config <code className="font-mono text-steel-100">sandelin-reactivity.v1.json</code>,
          masih berstatus <code className="text-hazard-yellow">unverified</code> ke satu
          artikel AGA/GAA spesifik) alih-alih melihat silikon saja.
        </p>
      </Section>

      <Section heading="Empat zona reaktivitas">
        <p>
          GalvaAI mengelompokkan reaktivitas jadi empat zona (lihat kalkulator{" "}
          <Link href="/tools" className="underline decoration-dotted hover:text-steel-100">
            Steel reactivity
          </Link>
          ) — angka batasnya dibaca langsung dari config, bukan diketik manual di halaman ini:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="stamp-label text-left">
                <th className="border-b border-panel-border pb-2 pr-4">Zona</th>
                <th className="border-b border-panel-border pb-2 pr-4">Si + 2,5P (±)</th>
                <th className="border-b border-panel-border pb-2">Perilaku</th>
              </tr>
            </thead>
            <tbody>
              {sandelin.zones.map((z, i) => (
                <tr key={z.zone}>
                  <td className="border-b border-panel-border py-2 pr-4 font-medium text-steel-100">
                    {ZONE_LABEL[z.zone] ?? z.zone}
                  </td>
                  <td className="border-b border-panel-border py-2 pr-4 font-mono">{zoneRangeLabel(i)}</td>
                  <td className="border-b border-panel-border py-2">{z.expectation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sandelin.unverified && (
          <p className="text-xs text-hazard-yellow">
            Config ini <code>unverified</code> — batas zona rule-of-thumb ini masih perlu
            diverifikasi ke satu artikel AGA/GAA bersitasi eksplisit (lihat skill
            hdg-standards-config). Jangan pakai sebagai dasar penolakan baja.
          </p>
        )}
      </Section>

      <Misconception>
        Coating yang <strong>tebal dan abu-abu kusam bukan cacat</strong> secara spesifikasi,
        selama ketebalan dan adhesinya memenuhi syarat standar yang dipakai. Warna kusam
        muncul karena lapisan zeta yang tumbuh sampai ke permukaan (menggantikan lapisan eta
        yang mengkilap), dan ketahanan korosinya justru sebanding atau lebih baik karena lebih
        tebal{" "}
        <Cite org="GAA" href="https://gaa.com.au/factors-that-influence-appearance/" note="Factors That Influence Appearance" />
        . Ini salah satu kesalahpahaman paling sering di lapangan — perlu dikomunikasikan ke
        owner sejak awal proyek, terutama untuk elemen{" "}
        <G id="aess">AESS</G>.
      </Misconception>

      <SafetyNote>
        Baja yang sangat reaktif juga menaikkan risiko lapisan getas/flaking pada coating
        yang sangat tebal. Ini isu kualitas (bukan risiko ledakan seperti venting), tapi tetap
        perlu dievaluasi galvanizer sebelum produksi massal — terutama saat mencampur baja
        berbeda kimia dalam satu assembly, karena tampilan akan tidak seragam.
      </SafetyNote>
    </>
  );
}
