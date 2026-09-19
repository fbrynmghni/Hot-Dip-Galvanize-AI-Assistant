import { Cite } from "../_components/citation";
import { G } from "../_components/glossary-link";
import { Section, Misconception, SafetyNote } from "../_components/article-shell";

export default function DuplexArticle() {
  return (
    <>
      <Section heading="Efek sinergi, bukan sekadar penjumlahan">
        <p>
          <G id="duplex-system">Duplex system</G> menggabungkan HDG dengan cat atau powder
          coating di atasnya. Kombinasi keduanya memberi proteksi korosi yang lebih baik
          daripada masing-masing sistem sendirian — umur gabungannya bisa mencapai{" "}
          <strong>1,5–2,3 kali</strong> penjumlahan umur HDG saja dan umur cat saja. Misalnya,
          bila HDG saja memberi 70 tahun bebas perawatan dan cat saja 10 tahun, kombinasi
          duplex bisa memberi 120–184 tahun bebas perawatan di lingkungan yang sama{" "}
          <Cite org="AGA" href="https://galvanizeit.org/knowledgebase/article/duplex-systems-paint-or-powder-coating-over-hdg" note="Duplex Systems: Paint or Powder Coating Over HDG" />
          .
        </p>
        <p>
          Mekanismenya dua arah: lapisan cat/powder di luar memperlambat laju konsumsi zinc di
          bawahnya, sementara zinc di bawah bertindak sebagai <em>noble primer</em> yang
          mencegah korosi merambat dari pinhole atau goresan kecil pada lapisan cat — beda
          dengan cat di atas baja polos, yang korosinya bisa menyebar dan mengangkat cat di
          sekitarnya.
        </p>
      </Section>

      <Section heading="Kunci keberhasilan: persiapan permukaan">
        <p>
          Permukaan HDG yang licin dan mengkilap butuh penghalusan dan pembersihan (umumnya
          sweep blasting ringan) agar cat/powder bisa menempel dengan baik{" "}
          <Cite org="GAA" href="https://gaa.com.au/painting-powder-coating-galvanizing/" note="Painting & Powder Coating Galvanizing" />
          . Persiapan permukaan untuk cat mengikuti ASTM D6386, untuk powder coating mengikuti
          ASTM D7803.
        </p>
        <SafetyNote>
          Hindari <strong>primer berbasis alkyd</strong> langsung di atas zinc. Reaksi
          saponifikasi antara alkyd dan permukaan zinc menyebabkan delaminasi cat — ini
          penyebab kegagalan duplex yang paling sering ditemui{" "}
          <Cite org="GAA" href="https://designmanual.gaa.com.au/index.php/painting/painting-for-enhanced-durability/" note="Painting for Enhanced Durability — After Fabrication Design Manual" />
          .
        </SafetyNote>
      </Section>

      <Section heading="Kapan duplex bisa jadi kontra-produktif">
        <p>
          Di kategori korosivitas tinggi (C3–C5), mengecat HDG dengan sistem cat yang tidak
          tepat — primer salah, ketebalan total kurang, atau aplikasi tidak merata — justru
          bisa <strong>mempercepat korosi zinc</strong> dan memperpendek umur layanan
          dibanding HDG saja tanpa cat sama sekali{" "}
          <Cite org="GAA" href="https://gaa.com.au/painting-powder-coating-galvanizing/" note="Painting & Powder Coating Galvanizing" />
          . Ketebalan sistem cat juga perlu dinaikkan seiring lingkungan makin korosif — sistem
          yang cukup untuk C2 belum tentu cukup untuk C4.
        </p>
      </Section>

      <Misconception>
        Mengecat HDG <strong>bukan langkah default yang selalu menguntungkan</strong>. Kalau
        tujuannya murni proteksi korosi tambahan tanpa kebutuhan warna/estetika khusus, HDG
        saja sering sudah cukup — duplex system paling masuk akal saat ada kebutuhan warna
        (safety coding, identitas korporat) atau lingkungan sangat agresif yang butuh proteksi
        ekstra di atas HDG.
      </Misconception>
    </>
  );
}
