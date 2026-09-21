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

**Biaya:** setiap kasus = satu chat completion sungguhan ke OpenAI (gpt-5.5)
lewat orchestrator yang sama dipakai `/api/chat`, **plus satu panggilan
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

## Menumbuhkan ke 150 kasus

Ikuti prioritas di `hdg-answer-eval/references/golden-set.md` §"Arah
penumbuhan ke 150": titik batas Table 1 ASTM dulu, lalu batas ISO/AS-NZS,
lalu 7 kategori material, lalu kasus keselamatan, lalu troubleshooting, baru
out-of-domain. Tambah entri baru ke `golden-set.ts` mengikuti tipe
`GoldenCase` di file yang sama -- isi `expectedToolInput` berdasarkan tabel
nyata di `packages/engineering-config/`, jangan menebak angka.
