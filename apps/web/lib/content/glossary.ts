export type GlossaryEntry = {
  id: string;
  term: string;
  def: string;
};

// Sumber: .claude/skills/hdg-content-writer/references/glossary.md
// Dipakai oleh /glossary dan oleh komponen <G id="..."> di artikel /learn
// untuk menautkan istilah di penyebutan pertama.
export const GLOSSARY: GlossaryEntry[] = [
  { id: "kettle", term: "Kettle", def: "Bak zinc cair tempat baja dicelup, dijaga sekitar 445–455°C." },
  { id: "pickling", term: "Pickling", def: "Pembersihan asam (HCl encer atau H2SO4 dipanaskan) untuk menghilangkan karat dan mill scale sebelum galvanis." },
  { id: "flux", term: "Flux", def: "Larutan zinc ammonium chloride yang mencegah re-oksidasi permukaan baja sebelum dicelup ke kettle." },
  { id: "dross", term: "Dross", def: "Endapan paduan Zn–Fe yang terbentuk dan mengendap di dasar kettle selama proses galvanis." },
  { id: "ash", term: "Ash", def: "Oksida zinc yang terbentuk di permukaan bath molten zinc." },
  { id: "bare-spot", term: "Bare spot", def: "Area pada produk yang tidak terlapis zinc sama sekali, umumnya akibat kontaminasi permukaan sebelum galvanis." },
  { id: "wet-storage-stain", term: "Wet storage stain / white rust", def: "Noda putih yang muncul saat produk galvanis disimpan lembap tanpa sirkulasi udara — produk korosi zinc awal." },
  { id: "venting", term: "Venting / drainage", def: "Lubang pada rongga tertutup untuk jalan keluar-masuk udara, larutan proses, dan zinc cair." },
  { id: "sandelin-effect", term: "Sandelin effect", def: "Lonjakan reaktivitas baja pada rentang kadar silikon tertentu, menghasilkan coating yang jauh lebih tebal dan kusam." },
  { id: "duplex-system", term: "Duplex system", def: "Kombinasi HDG dengan lapisan cat atau powder coating di atasnya untuk proteksi korosi tambahan." },
  { id: "time-to-first-maintenance", term: "Time to first maintenance", def: "Estimasi waktu sampai sebagian kecil (umumnya ~5%) permukaan baja dasar mulai berkarat, menandai kebutuhan perawatan pertama." },
  { id: "overtapping", term: "Overtapping", def: "Pembesaran ulir mur agar tetap bisa dipasang pada baut yang sudah bertambah diameter akibat lapisan zinc." },
  { id: "centrifuging", term: "Centrifuging / spinning", def: "Pemutaran komponen kecil (baut, mur, fastener) setelah dicelup untuk membuang zinc berlebih sebelum memadat." },
  { id: "progressive-dipping", term: "Progressive dipping", def: "Teknik mencelup bertahap untuk item yang panjangnya melebihi dimensi kettle." },
  { id: "patina", term: "Patina", def: "Lapisan produk korosi zinc (zinc oxide → zinc hydroxide → zinc carbonate) yang stabil dan memperlambat laju korosi lebih lanjut." },
  { id: "mill-scale", term: "Mill scale", def: "Lapisan oksida besi yang terbentuk di permukaan baja selama proses rolling panas di pabrik baja." },
  { id: "intermetallic-layer", term: "Intermetallic layer", def: "Lapisan paduan Fe–Zn yang terbentuk lewat reaksi metalurgi antara besi dan zinc cair, bukan sekadar lapisan permukaan." },
  { id: "cathodic-protection", term: "Sacrificial / cathodic protection", def: "Perlindungan baja karena zinc lebih anodik dan terkorosi lebih dulu — goresan kecil pada coating tetap terlindungi." },
  { id: "aess", term: "AESS", def: "Architecturally Exposed Structural Steel — baja struktural yang tampilannya jadi bagian desain arsitektural, bukan tersembunyi." },
  { id: "masking", term: "Masking", def: "Menutup area tertentu (mis. faying surface slip-critical, ulir) agar tidak terlapis zinc." },
  { id: "lmac", term: "LMAC", def: "Liquid Metal Assisted Cracking — retak akibat interaksi zinc cair dengan baja bertegangan tinggi; jarang terjadi." },
  { id: "reference-area", term: "Reference area", def: "Area acuan pengukuran ketebalan coating menurut ISO 1461 / AS-NZS 4680." },
  { id: "specimen", term: "Specimen", def: "Benda uji untuk pengukuran ketebalan coating menurut ASTM A123." },
];

export function getGlossaryEntry(id: string): GlossaryEntry | undefined {
  return GLOSSARY.find((g) => g.id === id);
}
