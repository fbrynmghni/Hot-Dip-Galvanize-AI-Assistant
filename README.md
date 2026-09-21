# GalvaAI — AI Assistant untuk Hot Dip Galvanizing

Knowledge hub dan AI assistant yang menjawab pertanyaan seputar **hot dip
galvanizing** (batch / after-fabrication) secara akurat, bersumber jelas, dan
praktis — dari _"berapa ketebalan coating minimum untuk plat 10 mm?"_ sampai
_"kenapa hasil galvanis saya kusam abu-abu dan tebal?"_

Dibangun dari sudut pandang metallurgical engineer yang bekerja di plant HDG,
dipadukan dengan arsitektur RAG + LLM + tool calling.

Proyek ini portofolio & edukasi, bukan produk komersial — tidak ada rencana
monetisasi.

---

## Kenapa bukan sekadar chatbot

Di domain ini, jawaban yang *terdengar* benar tapi salah satu angka
ketebalannya bisa berujung pada sengketa inspeksi: produk yang sebenarnya lolos
ditolak, atau produk yang gagal justru diterima. Jadi arsitekturnya dibangun
di atas beberapa aturan yang tidak bisa ditawar:

| Aturan | Konsekuensi teknis |
|---|---|
| **LLM tidak menghitung angka engineering** | Ketebalan, umur layanan, konversi satuan, dan reaktivitas dikerjakan fungsi murni yang teruji, bukan ditebak model |
| **Angka berasal dari config terversi** | Tidak ada angka standar yang di-hardcode di kode atau diketik manual di halaman konten |
| **Standar tidak pernah dicampur** | Angka ASTM dan ISO/AS-NZS tidak berada di satu tabel tanpa label |
| **Verifikasi sebelum config, test sebelum kode** | Setiap angka dicek ke dokumen standar asli; titik batas punya unit test lebih dulu |
| **Sel kosong bukan izin menebak** | Kombinasi yang tidak dicakup tabel dikembalikan sebagai `NOT_DEFINED` beserta arahan |
| **Keselamatan disebut saat relevan** | Rongga tertutup tanpa vent dapat meledak di kettle — ini isu safety, bukan kualitas |
| **Setiap klaim teknis bersitasi** | Link ke sumber AGA/GAA yang bisa dicek pembaca |

Contoh kenapa ini penting: baja 10 mm dengan rata-rata terukur 90 µm **lolos**
ISO 1461 (≥ 85), **lolos** ASTM A123-24 sebagai _plate_ (Grade 75), tapi
**tidak lolos** sebagai _rolled beam_ (Grade 100). Satu produk, tiga jawaban
berbeda — tergantung standar dan kategori materialnya.

---

## Fitur

- **Chat** (`/chat`) — tanya jawab berbasis retrieval (RAG) + tool calling ke
  OpenAI. Angka selalu dihitung oleh kalkulator di baliknya, jawaban ditutup
  dengan sitasi `[AGA]`/`[GAA]`, dan setiap ukuran yang disebut (mm atau in)
  otomatis ditampilkan dengan padanan satuannya supaya user tidak perlu
  mengonversi sendiri.
- **Kalkulator** (`/tools`) — ketebalan coating (ASTM A123, ISO 1461, AS/NZS
  4680), estimasi umur layanan, dan screening reaktivitas baja (Sandelin).
  Semua fungsi murni yang diuji di titik batas standar.
- **Knowledge Hub** (`/learn`) — 10 artikel yang membahas proses galvanizing
  sampai life-cycle cost, plus glosarium istilah EN–ID dan daftar sumber yang
  disitasi.

---

## Coba sendiri

Butuh Node.js 20+ dan API key OpenAI.

```bash
git clone <url-repo-ini>
cd "AI Assistant HDG"
npm install
cp .env.example .env        # isi OPENAI_API_KEY minimal
npm run dev                 # buka http://localhost:3000
```

Perintah lain yang berguna:

```bash
npm test                    # vitest, ~100 test (kalkulator, RAG, tool routing, dst.)
npm run eval                # golden set lewat orchestrator sungguhan — biaya API nyata, lihat eval/README.md
```

---

## Status proyek

**Fase 0 — Persiapan.** Selesai. Blueprint, 6 skill Claude Code yang
mengodifikasi disiplin engineering-nya, config awal 4 standar, dan tinjauan
lisensi AGA/GAA sudah beres (ringkasannya ada di
[`legal.md`](.claude/skills/hdg-rag-ingest/references/legal.md)). Verifikasi
resmi angka standar masih menunggu — lihat catatan di bawah.

**Fase 1 — MVP.** Aplikasinya jalan end-to-end: chat, tiga kalkulator, dan
knowledge hub semua sudah bisa dicoba di atas. Yang belum: crawl langsung ke
situs AGA/GAA (retrieval saat ini berjalan di atas hasil index konten
`/learn` sendiri, bukan hasil crawl situs asosiasi — GAA juga memblokir
scraping lewat robots.txt), dan vector store masih berupa file JSON lokal,
belum Postgres/pgvector.

**Fase 2 — Kualitas.** Hybrid search (BM25 + cosine, Reciprocal Rank Fusion)
sudah berjalan. Golden set berisi 123 dari target 150 kasus (lihat
`eval/README.md` dan `.claude/skills/hdg-answer-eval/references/golden-set.md`
"Arah penumbuhan ke 150" untuk sisa prioritas), dengan eval runner
(`npm run eval`) yang mengukur numeric correctness, standard mix-up, safety
recall, dan tool-call correctness secara deterministik. Faithfulness dan
citation accuracy sekarang lewat LLM-judge (`npm run eval -- --no-judge`
untuk melewatinya bila cuma perlu cek murah/cepat) -- skornya agregat per
korpus, belum divalidasi terhadap review manual manusia. Re-ranking
(Cohere/Voyage) dan dashboard eval **sengaja tidak dikerjakan** -- di luar
scope proyek portofolio ini (biaya API tambahan & UI terpisah yang tidak
sepadan untuk skala golden set saat ini); laporan eval cukup lewat CLI
(`npm run eval`).

**Fase 3 — Pro features.** Belum dimulai: vent hole advisor, defect photo
triage, export laporan PDF, konteks Indonesia (SNI, harga lokal).

> **Angka standar di repo ini belum diverifikasi secara resmi.** Semua config
> ditandai `"unverified": true`, dan setiap output tool membawa status ini
> sampai ke jawaban. Jangan dipakai sebagai dasar keputusan inspeksi sebelum
> diverifikasi ke edisi standar yang dimiliki secara sah — lihat aturan #12 di
> `CLAUDE.md` untuk kenapa status ini permanen di proyek non-komersial ini.

---

## Struktur repo

```
.
├── CLAUDE.md                      # Aturan aktif + arsitektur (dibaca tiap sesi kerja)
├── docs/blueprint-v1.md           # Blueprint naratif utuh (arsip)
├── .claude/skills/                # Disiplin engineering, dikodifikasi sebagai skill
│   ├── hdg-standards-config/      # Tabel standar & prosedur verifikasi
│   ├── hdg-engineering-tool/      # Resep kalkulator deterministik
│   ├── hdg-rag-ingest/            # Crawl, chunking, retrieval, legal
│   ├── hdg-chat-guardrails/       # System prompt, tool calling, guardrail
│   ├── hdg-content-writer/        # Konten knowledge hub
│   └── hdg-answer-eval/           # Golden set & metrik kualitas
├── apps/web/                      # Next.js 15 + TypeScript + Tailwind
│   ├── app/(hub)/learn/           # 10 artikel knowledge hub
│   ├── app/(hub)/glossary/        # Glosarium EN ↔ ID
│   ├── app/(hub)/sources/         # Daftar sumber AGA/GAA yang disitasi
│   ├── app/chat/                  # UI chat
│   ├── app/tools/                 # UI kalkulator
│   ├── app/api/chat/route.ts
│   ├── app/api/tools/[name]/route.ts
│   └── tests/                     # vitest
├── packages/engineering-config/   # Tabel standar (JSON, versioned) — sumber angka
├── workers/ingest/                # Crawler & embedder (Python) — pipeline siap, crawl AGA sungguhan belum dijalankan
└── eval/                          # Golden set (golden-set.ts) + runner npm run eval
```

---

## Skill

Repo ini menyimpan disiplin engineering-nya sebagai skill Claude Code, bukan
hanya sebagai dokumen — jadi aturannya benar-benar dipakai tiap kali kode di
area terkait disentuh, bukan cuma dibaca sekali lalu terlupakan.

| Skill | Dipanggil saat |
|---|---|
| `hdg-standards-config` | Menyentuh tabel/angka standar, verifikasi edisi, file config |
| `hdg-engineering-tool` | Membuat atau mengubah kalkulator engineering |
| `hdg-rag-ingest` | Crawler, chunking, embedding, retrieval |
| `hdg-chat-guardrails` | System prompt, tool calling, orchestrator, guardrail |
| `hdg-content-writer` | Menulis halaman `/learn`, glosarium, FAQ |
| `hdg-answer-eval` | Golden set, metrik, uji regresi jawaban |

Perubahan tabel standar atau aturan system prompt wajib disertai kasus baru
di golden set — dua-duanya saling mengunci.

---

## Tech stack

| Layer | Dipakai sekarang | Rencana |
|---|---|---|
| Framework | Next.js 15 + TypeScript, Tailwind CSS | — |
| LLM | OpenAI API (`gpt-5.5`), tool calling | — |
| Embedding | OpenAI `text-embedding-3-large` | — |
| Retrieval | Lokal: BM25 + cosine similarity (Reciprocal Rank Fusion) atas cache JSON | Supabase Postgres + pgvector |
| Re-ranking | — | Cohere Rerank / Voyage rerank |
| Ingestion | Python (httpx, trafilatura, pdfplumber) — pipeline & test siap | Crawl AGA sungguhan (GAA diblokir robots.txt) |
| Validasi | Zod (TS) / Pydantic (Py) | — |
| Deploy | Lokal (`npm run dev`) | Vercel + Supabase + cron worker |

---

## Standar yang didukung

| Standar | Konteks | Output |
|---|---|---|
| **ASTM A123/A123M-24** | Amerika Utara, banyak proyek EPC/oil & gas | Coating Grade per kategori material (7 kategori) + tebal terukur |
| **ISO 1461** | Internasional, Eropa, Asia | Local min & mean min (µm) per tebal baja |
| **AS/NZS 4680** | Australia & Selandia Baru | Local min & average min (µm) per tebal baja |
| **ISO 9223** | Klasifikasi korosivitas C1–CX | Laju korosi zinc untuk estimasi umur |

ISO 1461 dan AS/NZS 4680 disimpan sebagai config terpisah meski tabelnya
mirip — batas di 1,5 mm berbeda arah (ISO `≥ 1,5` → 45/55; AS/NZS `≤ 1,5` →
35/45). Baut, mur, dan hardware yang di-centrifuge mengikuti ASTM A153,
bukan A123.

---

## Sumber & atribusi

Pengetahuan domain bersumber dari dua asosiasi industri:

- **American Galvanizers Association (AGA)** — https://galvanizeit.org/
- **Galvanizers Association of Australia (GAA)** — https://gaa.com.au/

Proyek ini **tidak berafiliasi resmi** dengan AGA maupun GAA, dan tidak
menggunakan logo atau merek keduanya. Konten hub ditulis ulang dengan bahasa
sendiri dan selalu menyertakan tautan ke sumbernya; halaman sumber tidak
ditampilkan ulang secara utuh. Kalkulator milik asosiasi (*Life-Cycle Cost
Calculator*, *Durability of Galvanizing Estimator*) dirujuk lewat link, tidak
di-clone.

Teks standar ASTM/ISO/AS-NZS berhak cipta dan **tidak dimuat utuh** di repo
ini — yang disimpan hanya nilai numerik yang diperlukan tool, beserta rujukan
nomor tabel dan klausulnya. Aturan lengkap ada di
[`legal.md`](.claude/skills/hdg-rag-ingest/references/legal.md).

---

## Disclaimer

GalvaAI bersifat **edukatif dan pendukung keputusan**. Ini bukan pengganti
engineer atau inspector berwenang. Keputusan desain, spesifikasi, dan
penerimaan hasil galvanis tetap berada pada pihak yang berwenang, mengacu pada
edisi standar yang berlaku di proyek masing-masing.

---

## Lisensi

[MIT](LICENSE) — berlaku untuk kode dan konten asli repo ini. Tidak berlaku
untuk materi pihak ketiga yang dirujuk (AGA, GAA, dan badan standar).
