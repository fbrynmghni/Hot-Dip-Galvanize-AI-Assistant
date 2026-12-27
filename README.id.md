[English](README.md) · **Bahasa Indonesia**

![Halaman depan GalvaAI: gambar pixel crane mencelup balok baja ke kettle seng](docs/images/home.png)

# GalvaAI: asisten AI untuk hot-dip galvanizing

**Tanya soal lapisan seng pada baja. Angkanya dihitung kode yang sudah dites, AI yang menjelaskan, dan sumbernya bisa kamu cek.**

**[Coba langsung](https://galva-ai.onrender.com)**. Server gratisnya tidur kalau tidak dipakai, jadi halaman pertama bisa butuh sekitar satu menit dan jawaban bisa sampai 30 detik.

Saya Febryan, QA/QC engineer dengan pengalaman 5+ tahun di hot-dip galvanizing. Proyek ini menggabungkan pengalaman saya di bidang kualitas dengan AI engineering.

## Masalahnya

Jembatan, tower, dan pagar sering dicelup ke seng cair (sekitar 450 °C) supaya tidak berkarat. Proses ini disebut hot-dip galvanizing. Setelah itu, inspektur mengukur lapisan sengnya dan memutuskan apakah sudah cukup tebal.

Keputusan ini gampang salah, karena **hasil ukur yang sama bisa lolos di satu standar tapi gagal di standar lain**. Contohnya baja setebal 10 mm dengan rata-rata lapisan 90 µm (0,09 mm):

| Aturan yang dipakai | Rata-rata minimum | Hasil |
|---|---|---|
| ISO 1461 | 85 µm | ✅ Lolos |
| ASTM A123, pelat baja | 75 µm | ✅ Lolos |
| ASTM A123, balok struktur | 100 µm | ❌ Gagal |

Kalau salah baca baris, baja yang bagus ditolak, atau baja yang jelek malah dikirim.

Chatbot biasa bisa memperparah masalah ini, karena bisa memberi angka salah yang terdengar benar.

## Solusinya

GalvaAI membagi tugasnya: **kode yang menghitung, AI yang menjelaskan.**

![Chat menjawab apakah lapisan 90 mikron lolos ISO 1461, lengkap dengan sumber](docs/images/chat.png)

*Jawaban asli dari web yang sedang online, ditampilkan dengan desain terbaru. "Belum terverifikasi" artinya tabel standarnya belum dicocokkan dengan dokumen resmi.*

| Fitur | Fungsinya |
|---|---|
| **Chat** | Menjawab pertanyaan dengan bahasa sederhana dan mencantumkan sumber |
| **Kalkulator** | Mengecek ketebalan lapisan menurut tiga standar, memperkirakan umur lapisan, dan menandai baja yang bereaksi kuat dengan seng |
| **Knowledge hub** | 10 artikel singkat dan glosarium, dengan link ke asosiasi galvanizing Amerika dan Australia (AGA dan GAA) |

## Cara kerjanya

```mermaid
flowchart TD
    U[Kamu bertanya] --> API[Server memeriksa permintaan<br/>dan membatasi jumlah pertanyaan]
    API --> S[Pencarian: mencari bagian artikel<br/>yang cocok di knowledge hub]
    S --> AI[Model AI membaca pertanyaan<br/>dan potongan artikel]
    AI -->|butuh angka| C[Kalkulator: kode yang sudah dites]
    T[(Tabel standar<br/>file JSON)] --> C
    C -->|hasil pasti| AI
    AI --> R[Jawaban dengan sumber]
```

1. **Cari.** Server mencari bagian artikel yang cocok dengan pertanyaan. Pola ini disebut RAG (retrieval-augmented generation): AI membaca dulu, baru menjawab.
2. **Hitung.** Kalau butuh angka, AI meminta kalkulator bekerja. Ini disebut tool calling. AI diperintahkan untuk tidak menghitung angkanya sendiri.
3. **Jelaskan.** AI mengubah hasilnya jadi jawaban singkat. Sumbernya ditampilkan di bawah jawaban.

## Tech stack

| Bagian | Teknologi | Alasannya |
|---|---|---|
| Web dan server | Next.js 15, React 19, TypeScript | Halaman dan API ada di satu aplikasi, jadi cukup satu yang di-deploy |
| Desain | Tailwind CSS, tema pixel art sendiri | Seragam dengan proyek saya yang lain |
| Model AI | `gpt-oss-120b` di Groq | Bisa mulai gratis, mendukung tool calling, dan mengikuti format OpenAI, jadi penyedianya bisa diganti lewat setelan |
| Pencarian | BM25 (pencarian kata kunci), ditulis dengan TypeScript | Groq tidak punya model embedding. Pencarian berdasarkan makna sudah dibuat, tapi sedang dimatikan |
| Pemeriksaan input | Zod | Menolak input yang salah sebelum masuk kalkulator |
| Pipeline data | Python | Mengumpulkan dan memotong artikel web. Sudah dibuat dan dites, tapi belum dijalankan ke situs aslinya |
| Testing | Vitest, pytest | 150 test untuk web, 37 untuk pipeline |
| Hosting | Render | Setiap push ke `main` otomatis di-deploy |

## Kemampuan yang ditunjukkan proyek ini

| Kemampuan | Lihat di mana |
|---|---|
| Membuat AI lebih aman dipakai untuk angka teknis | [`orchestrator.ts`](apps/web/lib/llm/orchestrator.ts) mengatur urutan pencarian, AI, dan kalkulator |
| Mengubah standar industri jadi kode yang teruji | [`coating-thickness/`](apps/web/lib/tools/coating-thickness) dan [test titik batasnya](apps/web/tests/coating-thickness.test.ts) |
| Membangun pencarian untuk AI (RAG) | [`retrieve.ts`](apps/web/lib/rag/retrieve.ts) |
| Memeriksa jawaban AI secara sistematis | [123 pertanyaan uji](eval/golden-set.ts) dan [skrip penilaian](apps/web/scripts/run-eval.tsx) |
| Menyiapkan aplikasi untuk dipakai publik | [Pembatasan request](apps/web/lib/rate-limit.ts) dan [setelan deployment](render.yaml) |

### Keputusan yang bisa saya jelaskan

- **AI tidak boleh menghitung.** Akibatnya perlu satu panggilan tambahan ke model, tapi angkanya berasal dari kode yang bisa dites.
- **Sel kosong tetap kosong.** Kalau standar tidak mengatur suatu kasus, kalkulator menjawab "tidak didefinisikan", bukan menebak dari baris terdekat.
- **Standar tidak pernah dicampur.** ISO 1461 dan AS/NZS 4680 hampir sama, tapi memperlakukan baja 1,5 mm secara berbeda, jadi masing-masing punya file sendiri.
- **Saya ganti penyedia AI supaya tetap gratis.** Pindah dari OpenAI ke Groq berarti melepas pencarian berdasarkan makna untuk sementara.

## Cara pengujiannya

- **Kalkulator:** test otomatis memeriksa tepat di ketebalan tempat aturannya berubah, karena di situ kesalahan biasanya terjadi.
- **Jawaban AI:** proyek ini punya 123 pertanyaan beserta hasil yang diharapkan. **Model yang sekarang belum dinilai dengan pertanyaan itu.** Pengujian pertama, dengan model sebelumnya, berhenti di pertanyaan 81 karena kredit API habis. Pengujian itu juga menunjukkan skrip penilaiannya menghitung pertanyaan yang belum terjawab sebagai lolos. Skripnya sudah saya perbaiki, dan skor lama itu tidak saya pakai. Detailnya ada di [catatan evaluasi](eval/README.md).

## Keterbatasan

- **Jangan dipakai untuk menerima atau menolak produk sungguhan.** Angka standarnya berasal dari halaman web publik, bukan dokumen resmi berbayar, jadi setiap hasil ditandai "unverified".
- Sumber pengetahuannya masih kecil: 10 artikel yang dirangkum dari halaman AGA dan GAA.
- Pencarian kata kunci bisa meleset kalau pertanyaan memakai istilah yang berbeda dari artikel.
- Paket AI gratis punya batas harian. Kalau habis, chat menampilkan error, tapi kalkulator dan artikel tetap jalan.
- Pertanyaan dikirim ke Groq, perusahaan di luar proyek ini. Jangan masukkan data rahasia.

**Berikutnya:** menilai model yang sekarang dengan 123 pertanyaan itu, lalu menyalakan lagi pencarian berdasarkan makna dan membandingkan keduanya.

## Jalankan sendiri

Butuh Node.js 24 dan [API key Groq](https://console.groq.com/keys) gratis.

```bash
git clone https://github.com/fbrynmghni/Hot-Dip-Galvanize-AI-Assistant.git
cd Hot-Dip-Galvanize-AI-Assistant
npm install
cp .env.example .env
ln -s ../../.env apps/web/.env
```

Isi empat nilai ini di `.env`:

```
OPENAI_API_KEY=key_groq_kamu
OPENAI_BASE_URL=https://api.groq.com/openai/v1
OPENAI_MODEL=openai/gpt-oss-120b
RAG_VECTOR_SEARCH=off
```

Lalu buat index pencarian dan jalankan aplikasinya:

```bash
npm run index-hub --workspace=apps/web
npm run dev        # http://localhost:3000
npm test           # menjalankan test web
```

## Tentang

Dibuat oleh **Febryan Mughni**, QA/QC engineer yang sedang beralih ke AI engineering. [LinkedIn](https://www.linkedin.com/in/fbrynmghni/) · [GitHub](https://github.com/fbrynmghni) · [Proyek saya yang lain, QMS Copilot](https://github.com/fbrynmghni/qms-copilot)

Pengetahuannya berasal dari [American Galvanizers Association](https://galvanizeit.org/) dan [Galvanizers Association of Australia](https://gaa.com.au/). Proyek ini tidak berafiliasi dengan keduanya. Kode memakai [lisensi MIT](LICENSE).
