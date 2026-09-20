# Eval

Golden Q&A set + skrip metrik kualitas jawaban GalvaAI. Prosedur & definisi
lengkap ada di skill `.claude/skills/hdg-answer-eval/` (`references/golden-set.md`,
`references/metrics.md`) -- file ini cuma titik masuk praktis.

## Isi

- **`golden-set.ts`** -- 20 kasus awal (target skill: ≥ 150), typed TS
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
```

**Biaya:** setiap kasus = satu chat completion sungguhan ke OpenAI (gpt-5.5)
lewat orchestrator yang sama dipakai `/api/chat` -- bukan API baru, tapi tetap
biaya nyata per run. Jalankan manual saat ada perubahan system prompt, config
standar, atau tool -- bukan otomatis di CI/git hook.

## Yang sudah diukur vs belum

| Metrik | Status |
|---|---|
| Numeric correctness | ✅ Deterministik -- panggil tool kanonis langsung (bypass model), ekstrak angka bersatuan dari jawaban, cocokkan. Sesuai metrics.md #3: tidak pakai LLM-judge. |
| Standard mix-up rate | ✅ Berbasis `mustNotInclude` per kasus (praktik yang disebut metrics.md #4). |
| Safety recall | ✅ Keyword-based per `safetyPoints` (venting/embrittlement/engineer_in_the_loop) -- heuristik, bukan LLM-judge, jadi bisa false-negative bila model memparafrase di luar kata kunci yang dicek. |
| requires_clarification | ✅ Gagal bila tool terpanggil atau ada angka di jawaban tanpa klarifikasi. |
| Tool-call correctness | ✅ Ekstra di luar 5 metrik skill -- verifikasi tool yang benar-benar terpanggil model (nama + argumen kunci), bukan cuma isi jawaban akhir. |
| Faithfulness | ⬜ **Belum** -- butuh LLM-judge per klaim atomik (metrics.md #1). Ditandai STUB di laporan. |
| Citation accuracy | ⬜ **Belum** -- butuh LLM-judge per pasangan (klaim, URL) (metrics.md #2). Ditandai STUB di laporan. |
| Review manual (30/minggu) | ⬜ Proses manual, bukan skrip -- di luar cakupan runner ini. |

## Menumbuhkan ke 150 kasus

Ikuti prioritas di `hdg-answer-eval/references/golden-set.md` §"Arah
penumbuhan ke 150": titik batas Table 1 ASTM dulu, lalu batas ISO/AS-NZS,
lalu 7 kategori material, lalu kasus keselamatan, lalu troubleshooting, baru
out-of-domain. Tambah entri baru ke `golden-set.ts` mengikuti tipe
`GoldenCase` di file yang sama -- isi `expectedToolInput` berdasarkan tabel
nyata di `packages/engineering-config/`, jangan menebak angka.
