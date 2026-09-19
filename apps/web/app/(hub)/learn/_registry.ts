import type { ComponentType } from "react";
import ProcessArticle from "./_content/process";
import MetallurgyArticle from "./_content/metallurgy";
import SteelSelectionArticle from "./_content/steel-selection";
import DesignArticle from "./_content/design";
import SpecificationsArticle from "./_content/specifications";
import InspectionArticle from "./_content/inspection";
import RepairArticle from "./_content/repair";
import DuplexArticle from "./_content/duplex";
import CorrosionArticle from "./_content/corrosion";
import DurabilityArticle from "./_content/durability";

export type ArticleMeta = {
  slug: string;
  tag: string;
  title: string;
  dek: string;
  persona: string;
};

// Urutan & isi mengikuti hdg-content-writer/references/site-map.md.
export const ARTICLES: ArticleMeta[] = [
  {
    slug: "process",
    tag: "PROSES · 9 TAHAP",
    title: "Tahapan proses batch HDG",
    dek: "Dari degreasing sampai inspeksi akhir — apa yang terjadi di tiap tahap, dan kenapa surface preparation adalah penyebab #1 cacat coating.",
    persona: "Fabricator · Galvanizer / operator",
  },
  {
    slug: "metallurgy",
    tag: "METALURGI",
    title: "Lapisan Gamma–Delta–Zeta–Eta",
    dek: "Kenapa coating HDG terikat secara metalurgi, bukan mekanis seperti cat — dan apa artinya untuk ketahanan abrasi dan cathodic protection.",
    persona: "Mahasiswa / pengajar · QC inspector",
  },
  {
    slug: "steel-selection",
    tag: "KIMIA BAJA",
    title: "Pemilihan baja & Sandelin effect",
    dek: "Silikon dan fosfor dalam baja menentukan ketebalan dan tampilan coating — termasuk kenapa hasil abu-abu kusam bukan berarti gagal.",
    persona: "Galvanizer / operator · Procurement / owner",
  },
  {
    slug: "design",
    tag: "DESAIN & FABRIKASI",
    title: "Venting, distorsi, pengelasan, masking",
    dek: "Desain yang salah menyebabkan risiko ledakan di kettle, distorsi, dan hasil coating yang tidak sesuai — semuanya bisa dicegah sejak gambar kerja.",
    persona: "Fabricator",
  },
  {
    slug: "specifications",
    tag: "STANDAR",
    title: "ASTM vs ISO vs AS/NZS",
    dek: "Satu produk bisa mendapat tiga jawaban berbeda tergantung standar dan kategori material yang dipakai — dibandingkan berdampingan, tidak pernah dicampur.",
    persona: "Structural / civil engineer · QC inspector",
  },
  {
    slug: "inspection",
    tag: "INSPEKSI",
    title: "Kriteria terima / tolak",
    dek: "Bare spot, dross, flux inclusion, wet storage stain — mana yang boleh direpair, mana yang harus regalvanize, dan mana yang sebenarnya bukan cacat.",
    persona: "QC inspector",
  },
  {
    slug: "repair",
    tag: "REPAIR · ASTM A780",
    title: "Perbaikan coating HDG",
    dek: "Tiga metode repair yang diakui standar, batas luas yang masih boleh diperbaiki di plant, dan bedanya dengan repair di lapangan.",
    persona: "QC inspector · Galvanizer / operator",
  },
  {
    slug: "duplex",
    tag: "DUPLEX SYSTEM",
    title: "Cat & powder coating di atas HDG",
    dek: "Kombinasi HDG + cat bisa bertahan lebih lama dari penjumlahan umur keduanya — tapi primer yang salah bisa mempercepat korosi zinc, bukan memperlambat.",
    persona: "Procurement / owner · Structural / civil engineer",
  },
  {
    slug: "corrosion",
    tag: "KOROSI",
    title: "Dasar korosi & ISO 9223",
    dek: "Kenapa zinc melindungi baja lewat dua mekanisme sekaligus — barrier dan sacrificial — dan bagaimana kategori korosivitas C1–CX mengklasifikasikan lingkungan.",
    persona: "Mahasiswa / pengajar · Structural / civil engineer",
  },
  {
    slug: "durability",
    tag: "UMUR LAYANAN",
    title: "Durability & life-cycle cost",
    dek: "Mengubah ketebalan coating dan kategori korosivitas menjadi estimasi umur layanan — dan kenapa sering kali biaya awal HDG justru adalah biaya total.",
    persona: "Procurement / owner · Structural / civil engineer",
  },
];

export function getArticleMeta(slug: string): ArticleMeta | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

// Satu-satunya tempat slug dipetakan ke komponen artikel -- baik halaman
// /learn/[slug] maupun scripts/index-hub-content.tsx import dari sini,
// supaya menambah artikel ke ARTICLES tanpa menambah entrinya di sini
// gagal di kedua tempat lewat error yang sama, bukan cuma di salah satu.
export const COMPONENTS: Record<string, ComponentType> = {
  process: ProcessArticle,
  metallurgy: MetallurgyArticle,
  "steel-selection": SteelSelectionArticle,
  design: DesignArticle,
  specifications: SpecificationsArticle,
  inspection: InspectionArticle,
  repair: RepairArticle,
  duplex: DuplexArticle,
  corrosion: CorrosionArticle,
  durability: DurabilityArticle,
};
