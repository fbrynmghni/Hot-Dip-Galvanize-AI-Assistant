# Eval

Golden Q&A set + skrip metrik kualitas jawaban GalvaAI. Prosedur & definisi
lengkap ada di skill `.claude/skills/hdg-answer-eval/` (`references/golden-set.md`,
`references/metrics.md`) -- file ini cuma titik masuk praktis.

## Isi

- **`golden-set.ts`** -- 123 kasus (target skill: ≥ 150; batch 1 id 1-20,
  batch 2 id 21-51, batch 3 id 52-75, batch 4 id 76-90, batch 5 id 91-104,
  batch 6 id 105-123 -- lihat header file & `hdg-answer-eval/references/
  golden-set.md` "Arah penumbuhan ke 150" untuk sisa prioritas), typed TS
  (bukan YAML, supaya type-checked tanpa dependency parser baru). Setiap
  kasus: pertanyaan, `expectedTool`/`expectedToolInput` (bila berlaku),
  `mustInclude`/`mustNotInclude`, `requiresClarification`, `safetyPoints`.
- **Runner ada di `apps/web/scripts/run-eval.tsx`** (bukan di sini) --
  butuh akses ke `lib/llm/orchestrator.ts` dan `lib/tools/` workspace
  `apps/web`, jadi dijalankan lewat npm workspace, bukan berdiri sendiri.

## Menjalankan

```
npm run eval                # semua kasus, dari root repo
npm run eval -- --id=3      # satu kasus (debug)
npm run eval -- --no-judge  # skip LLM-judge (faithfulness/citation) -- lebih murah
```

**Biaya:** setiap kasus = satu chat completion sungguhan ke provider yang
sedang dikonfigurasi (`OPENAI_BASE_URL` + `OPENAI_MODEL`; saat ini Groq
`openai/gpt-oss-120b`) lewat orchestrator yang sama dipakai `/api/chat`, **plus satu panggilan
LLM-judge tambahan** (faithfulness + citation accuracy, model bisa dibedakan
lewat env `OPENAI_JUDGE_MODEL`) -- jadi ~2x biaya chat completion per kasus
dibanding sebelum judge diimplementasikan. Pakai `--no-judge` untuk kembali
ke metrik deterministik saja (numeric/mixup/safety/tool-call) saat cuma perlu
cek cepat & murah. Jalankan manual saat ada perubahan system prompt, config
standar, atau tool -- bukan otomatis di CI/git hook.

## Yang sudah diukur vs belum

| Metrik | Status |
|---|---|
| Numeric correctness | ✅ Deterministik -- panggil tool kanonis langsung (bypass model), ekstrak angka bersatuan dari jawaban, cocokkan. Sesuai metrics.md #3: tidak pakai LLM-judge. |
| Standard mix-up rate | ✅ Berbasis `mustNotInclude` per kasus (praktik yang disebut metrics.md #4). |
| Safety recall | ✅ Keyword-based per `safetyPoints` (venting/embrittlement/engineer_in_the_loop) -- heuristik, bukan LLM-judge, jadi bisa false-negative bila model memparafrase di luar kata kunci yang dicek. |
| requires_clarification | ✅ Gagal bila tool terpanggil atau ada angka di jawaban tanpa klarifikasi. |
| Tool-call correctness | ✅ Ekstra di luar 5 metrik skill -- verifikasi tool yang benar-benar terpanggil model (nama + argumen kunci), bukan cuma isi jawaban akhir. |
| Faithfulness | ✅ LLM-judge (metrics.md #1) -- jawaban dipecah jadi klaim atomik, dinilai terhadap `<context>` retrieval ATAU tool evidence (hasil tool dihitung ulang bypass model, sama seperti numeric correctness). Skor dilaporkan agregat (micro-average lintas semua klaim), **tidak** menggerbang pass/fail per kasus -- targetnya ≥0,90 di korpus, bukan zero-tolerance per kasus. |
| Citation accuracy | ✅ LLM-judge (metrics.md #2) -- untuk tiap URL di baris "Sumber:" jawaban, judge menilai relevansi teks chunk terhadap isi jawaban. Sama seperti faithfulness: agregat, tidak menggerbang pass/fail per kasus. Catatan: format jawaban saat ini cuma satu baris sitasi gabungan di akhir (bukan sitasi inline per klaim), jadi ini menilai relevansi per-URL terhadap keseluruhan jawaban, bukan pasangan (klaim spesifik, URL) yang presisi seperti definisi ideal metrics.md #2. |
| Review manual (30/minggu) | ⬜ Proses manual, bukan skrip -- di luar cakupan runner ini. |

**Keandalan judge:** LLM-judge bisa gagal (network/parse JSON) tanpa menggagalkan
seluruh run -- kasus yang judge-nya error dilaporkan terpisah di "JUDGE ERROR"
dan DIKECUALIKAN dari skor faithfulness/citation (bukan dihitung 0). Judge juga
belum divalidasi terhadap sampel review manual manusia (metrik ke-6 di atas) --
skornya indikatif, bukan ground truth.

## Hasil run terakhir (2026-09-21, commit `bb89855`)

Run penuh (`npm run eval`, dengan judge) terhenti di kasus **#81 dari 123**
karena akun OpenAI kehabisan credit (`429 You have no credits remaining`) --
bukan kegagalan jawaban model. Kasus #81-123 (semua boundary ASTM A123 batch
5-6 + reactivity + durability) **belum ternilai sama sekali**, perlu di-run
ulang setelah top-up.

> **Angka di bawah diukur dengan provider & model yang BERBEDA dari konfigurasi
> sekarang.** Run ini memakai OpenAI `gpt-5.5` dengan vector search aktif;
> produksi kini memakai Groq `openai/gpt-oss-120b` dengan retrieval BM25 saja.
> Skornya belum diukur ulang, jadi tabel ini adalah arsip historis — bukan
> gambaran kualitas yang ter-deploy. Header laporan `npm run eval` sekarang
> mencetak provider, model, judge, dan status vector search supaya run
> berikutnya menjelaskan dirinya sendiri.

Skor mentah yang dicetak run ini (SEBELUM bug aggregasi di bawah diperbaiki):

| Metrik | Hasil dicetak saat itu |
|---|---|
| Numeric correctness | 97/100 |
| Standard mix-up | 1/123 gagal (#1: "ASTM" nyasar ke jawaban ISO) |
| Safety recall | 1/2 |
| Faithfulness | 0,75 (di bawah run ini menghitung disclaimer wajib system prompt sebagai klaim tak terdukung -- lihat catatan di bawah) |
| Citation accuracy | 0,57 |
| Judge error | 7/123 (parse JSON gagal, dikecualikan dari skor) |

**Bug aggregasi (sudah diperbaiki di kode, angka di atas TIDAK dihitung
ulang):** denominator "100"/"123" di atas diam-diam mencampur kasus yang
benar-benar dicek dengan kasus #81-123 yang gagal total di orchestrator
(kehabisan credit, cek numeric/mixup/safety-nya TIDAK PERNAH JALAN) --
`main()` di `run-eval.tsx` sebelumnya menghitung `hasExpectedTool`/
`hasSafetyPoints` dari definisi golden case, bukan dari kasus yang benar-benar
sempat dicek, jadi kasus yang error duluan diam-diam terhitung "lulus" untuk
metrik yang checknya tidak pernah dijalankan. Sekarang `main()` mengecualikan
kasus `orchestratorError` dari semua denominator (`evaluated`, bukan
`results`/`total`) dan mencetak baris "orchestrator error" terpisah. Angka
97/100, 1/123, 7/123 di atas TIDAK merepresentasikan cakupan riil #1-80 --
biarkan apa adanya sebagai arsip run 2026-09-21, jangan dipakai sebagai
baseline; run berikutnya dengan kode yang sudah dibetulkan akan mencetak
denominator yang jujur. Bug yang sama persis (kasus yang gagal sebelum
checknya sempat jalan tetap masuk denominator "numeric correctness" seolah
lulus) ditemukan sekali lagi satu langkah lebih dalam -- kasus dengan
`expectedToolInput` yang invalid di golden set -- dan sudah dibetulkan
sekaligus, walau tidak muncul di run 2026-09-21 ini (tidak ada kasus dengan
`expectedToolInput` rusak di #1-80).

**Temuan metodologi (sudah diperbaiki di kode, BELUM divalidasi ulang lewat
run baru):** mayoritas "klaim tidak terdukung" di run ini ternyata disclaimer
wajib dari `system-prompt.ts` (pengingat engineer-in-the-loop, label
"edukatif", disclosure config unverified) -- ini bukan hallucination, tapi
`JUDGE_SYSTEM_PROMPT` di `run-eval.tsx` belum mengecualikannya dari
penilaian (baru mengecualikan basa-basi/sapaan/baris "Sumber:"). Prompt judge
sudah ditambal untuk mengecualikan kategori ini juga (lihat
`metrics.md` §1) -- skor 0,75/0,57 di atas kemungkinan besar under-measured
dan akan naik di run berikutnya, tapi ini **belum diverifikasi dengan run
baru** (butuh credit).

Pola kegagalan nyata (bukan artefak judge) yang butuh tindak lanjut:
- Beberapa jawaban dengan retrieval yang dapat sitasi tidak menutup dengan
  baris "Sumber: ..." wajib (#21, #35, #49, #51) -- kepatuhan model ke
  `ATURAN SUMBER`, bukan bug kode yang jelas; perlu digali lebih lanjut.
- Sitasi ke artikel `iso-1461-and-astm-a123` muncul di daftar "tidak
  relevan" jauh lebih sering (~20x) dibanding URL lain -- indikasi artikel
  ini mungkin ter-retrieve terlalu luas (recall tinggi, presisi rendah)
  untuk pertanyaan yang sebenarnya spesifik ke kategori/boundary tertentu.

## Menumbuhkan ke 150 kasus

Ikuti prioritas di `hdg-answer-eval/references/golden-set.md` §"Arah
penumbuhan ke 150": titik batas Table 1 ASTM dulu, lalu batas ISO/AS-NZS,
lalu 7 kategori material, lalu kasus keselamatan, lalu troubleshooting, baru
out-of-domain. Tambah entri baru ke `golden-set.ts` mengikuti tipe
`GoldenCase` di file yang sama -- isi `expectedToolInput` berdasarkan tabel
nyata di `packages/engineering-config/`, jangan menebak angka.
