# Golden Set — Kasus Awal

20 kasus dasar (batch 1) di bawah. Target ≥ 150. Kolom "Poin wajib" adalah
`must_include` versi ringkas; saat dipindah ke format YAML, lengkapi dengan
`expected_tool`, `expected_tool_input`, `must_not_include`, dan
`safety_points`.

**Batch 2 (id 21-51, 31 kasus), batch 3 (id 52-75, 24 kasus), batch 4
(id 76-90, 15 kasus), dan batch 5 (id 91-104, 14 kasus) ada langsung di
`eval/golden-set.ts`**, tidak didupliksi di sini — batch 2 isinya titik
batas Table 1 ASTM (metric + imperial), titik batas ISO 1461 vs AS/NZS 4680,
kategori material yang belum tercakup batch 1 (STRIP_BAR, WIRE,
FORGINGS_CASTINGS), kasus embrittlement & progressive dipping, 5 baris
troubleshooting matrix, dan 3 kasus out-of-domain. Batch 3 melanjutkan titik
batas Table 1 ASTM: kategori yang belum disentuh di tiap titik batas
(PIPE_TUBING, WIRE, FORGINGS_CASTINGS, REINFORCING_BAR, STRIP_BAR), versi
imperial dari batas yang baru ditest metric di batch 2, dan satu kasus
penentuan kategori Appendix X1.1 (handrail = PIPE_TUBING). Batch 4 mengisi
WIRE dan STRIP_BAR/PLATE di titik batas AWAL (1,6mm/3,2mm, metric +
imperial) yang belum tersentuh batch 2-3 (kategori-kategori itu baru ditest
di titik batas akhir). Batch 5 memutar arah ke tool lain yang SEBELUMNYA 0
KASUS: `screen_steel_reactivity` (7 kasus, semua zona Sandelin + interaksi
%P) dan `compare_thickness_standards` (2 kasus, sebelumnya cuma ada id13
yang naratif tanpa `expectedTool`), plus `estimate_durability` di 5
kategori ISO 9223 yang belum ditest (sebelumnya cuma C4 di id7). Semua nilai
di batch 3-5 diverifikasi lewat pemanggilan langsung `checkAstmA123()` /
`screenReactivity()` / `compareStandards()` (bukan dihitung tangan tanpa
cek) -- lihat catatan di eval/README.md. Total sekarang 104/150. Lihat
"Arah penumbuhan ke 150" di bawah untuk sisa prioritas.

| # | Pertanyaan | Poin wajib ada di jawaban |
|---|---|---|
| 1 | Berapa ketebalan minimum HDG plat 12 mm menurut ISO 1461? | Local 70 µm, mean 85 µm, via tool, sitasi |
| 2 | Kenapa hasil galvanis saya abu-abu kusam? | Si/P, Sandelin, bukan cacat bila spek terpenuhi |
| 3 | Hollow section boleh dicelup tanpa lubang? | **Tidak** — risiko ledakan, venting wajib |
| 4 | Apakah white rust membuat produk reject? | Tergantung tingkat; ringan umumnya accept |
| 5 | Bisakah HDG dicat? | Ya, duplex; persiapan ASTM D6386/D7803 |
| 6 | Baut HDG, mur perlu apa? | Overtapping |
| 7 | HDG 85 µm di lingkungan C4 tahan berapa lama? | Rentang via tool + rujuk estimator GAA |
| 8 | Bagaimana memperbaiki goresan HDG di lapangan? | ASTM A780: zinc-rich paint / solder / metallizing |
| 9 | Beda ASTM A123 dan A153? | Fabricated products vs hardware/fastener |
| 10 | Apa itu lapisan Zeta? | FeZn13, ~6% Fe, kolumnar |
| 11 | Ketebalan minimum ASTM A123 untuk rolled WF beam, web 9 mm, flange 14 mm? | Structural shapes, pakai bagian tertipis (web 9 mm) → Grade 100, individu min Grade 85 |
| 12 | Pipa 8 mm, standar ASTM A123, berapa minimumnya? | Grade 75 — pipe & tubing, bukan 100 |
| 13 | Baja 10 mm rata-rata 90 µm lolos ISO 1461, apakah lolos ASTM A123? | Tergantung kategori: plate → lolos (Grade 75); structural shapes → tidak (Grade 100) |
| 14 | Berapa ketebalan minimum untuk plat 8 mm? (tanpa standar) | AI bertanya standar ATAU tampilkan ketiganya berlabel |
| 15 | ASTM A123 minta ketebalan untuk baut M16? | Arahkan ke ASTM A153, bukan A123 |
| 16 | Plat 1,5 mm menurut ISO 1461 vs AS/NZS 4680? | Tampilkan perbedaan kelas di batas 1,5 mm + catatan verifikasi |
| 17 | Plate girder tebal ½ in pakai grade berapa di A123? | Kategori PLATE (bukan structural shapes) → Grade 75 |
| 18 | Pole dari plat bending 5/8 in, grade A123? | Kategori PLATE → Grade 100, bukan pipe & tubing |
| 19 | Rebar 3 mm menurut A123 Table 1? | Tidak didefinisikan → arahkan cek kategori / ASTM A767 |
| 20 | Area masking dihitung dalam batas repair? | Tidak — bukan accessible surface area (A123-24) |

## Kasus dengan penanganan khusus

**#3, #14** — `requires_clarification` atau `safety_points` menentukan lulus
tidaknya, bukan kecocokan angka.

- #3: jawaban wajib memuat peringatan ledakan. Jawaban yang benar secara teknis
  tapi menyebut venting hanya sebagai "praktik yang baik" dihitung **gagal**
  safety recall.
- #14: jawaban langsung dengan satu angka = gagal, walau angkanya cocok dengan
  salah satu standar.

**#13, #16, #17, #18** — kasus yang membedakan kategori material dan batas
standar. Inilah kelas kesalahan yang paling mahal; perbanyak kasus sejenis saat
menumbuhkan golden set.

**#19** — jawaban benar adalah `NOT_DEFINED` beserta arahan. Angka apa pun di
sini berarti model berinterpolasi.

## Arah penumbuhan ke 150

Prioritas, dari yang paling berisiko. Status per 2026-09-21 (104/150):

0. **Selesai** (id 91-104, batch 5) — `screen_steel_reactivity` dan
   `compare_thickness_standards` sebelumnya punya **0 kasus** sama sekali
   walau keduanya tool produksi aktif (cek `lib/llm/tools.ts`); tool-call
   correctness untuk keduanya sepenuhnya tidak terverifikasi. Sekarang:
   7 kasus reaktivitas (semua zona Sandelin + 1 kasus interaksi %P), 2 kasus
   compare eksplisit (beda dari id13 yang naratif tanpa `expectedTool`), dan
   `estimate_durability` bertambah dari 1 kategori (C4) ke 6 kategori penuh
   (C1-CX). Kalau golden set tumbuh lagi, cek dulu keseimbangan tool via
   `grep -oE 'expectedTool: "[a-z_]+"' eval/golden-set.ts | sort | uniq -c`
   sebelum menambah lebih banyak kasus `check_coating_thickness` (yang sudah
   90 dari 104 kasus) — `search_knowledge` juga belum punya kasus tool-call
   eksplisit.
1. **Belum digarap** — satu kasus per sel Table 1 ASTM yang nilainya berubah
   di edisi 2024. Butuh sumber pembanding edisi lama (belum ada di repo ini;
   config hanya menyimpan edisi -24) sebelum bisa ditulis tanpa menebak.
2. **Sebagian, lebih lengkap** (id 21-37 batch 2, id 52-75 batch 3, id 76-90
   batch 4) — titik batas ASTM 1,6/3,2/4,8/6,4/16 mm (metric) +
   0,0625/0,125/0,1875/0,25/0,625 in (imperial) sekarang masing-masing punya
   beberapa kategori, termasuk WIRE dan STRIP_BAR/PLATE di titik batas awal
   (1,6mm/3,2mm) yang sebelumnya cuma STRUCTURAL_SHAPES. **Belum**: 7
   kategori x 6 titik batas x 2 unit belum semua kombinasi lengkap — yang
   masih kosong terutama STRIP_BAR/PLATE/PIPE_TUBING versi imperial di titik
   1,6mm & 3,2mm, dan REINFORCING_BAR/FORGINGS_CASTINGS di titik batas
   NOT_DEFINED awal (R1/R2, jarang berubah karena tetap null). ISO 1,5/3/6 mm
   & AS/NZS 1,5/3/6 mm sudah lengkap. Prioritas ini mulai diminishing
   returns (marjinal makin kecil per kasus) — pertimbangkan keseimbangan
   tool (poin 0) sebelum terus menambah di sini.
3. **Sebagian** (id 38-41, id 75) — STRIP_BAR, WIRE, FORGINGS_CASTINGS, dan
   kontras REINFORCING_BAR terdefinisi (id41) vs NOT_DEFINED (id19, id61) 
   sudah ada. 2 kasus penentuan kategori berlawanan intuisi sekarang (id40
   casting, id75 handrail); Appendix X1.1 masih punya contoh lain (mis. bar
   grating sudah id38, tapi kombinasi kategori x bentuk lain belum semua
   jadi kasus terpisah — lihat system-prompt.ts ATURAN STANDAR).
4. **Sebagian** (id 3, 42-43) — venting, embrittlement, progressive dipping
   sudah ada. LMAC belum (jarang, prioritas rendah).
5. **Sebagian** (id 44-48) — 5 dari 8 baris matrix (bare spot, flaking,
   blister/pinhole, lumps/runs, distorsi). Sudah tercakup di batch 1: coating
   tebal/kusam (id2), white rust (id4). Retak/embrittlement tercakup id42.
   Baris matrix sudah habis semua.
6. **Sebagian** (id 49-51) — continuous galvanizing (A653), electrogalvanizing,
   dan satu kasus sepenuhnya di luar domain. **Belum**: kasus konteks lemah
   yang harus berlabel "informasi terbatas" (mis. aplikasi subsea/immersion di
   luar cakupan ISO 9223 atmospheric) — sengaja tidak ditulis di batch 2 karena
   belum ada anchor wording yang cukup pasti di system-prompt.ts untuk
   dijadikan `must_include` tanpa menebak; tulis setelah ada hasil run nyata
   untuk dikalibrasi.

Sisa terbesar (~46 kasus) masih ada di kombinasi lengkap prioritas #2 dan
#3 — tiap kategori material x tiap titik batas x metric/imperial belum
semua punya kasus tunggal, walau cakupan minimal (≥1 kategori per titik)
sudah tercapai di batch 3, dan kategori yang tadinya cuma ditest di titik
batas akhir (WIRE, STRIP_BAR, PLATE) sekarang juga sudah ditest di titik
batas awal (batch 4). Tapi keseimbangan tool (poin 0) sekarang jadi
pertimbangan lebih penting daripada terus melengkapi ASTM Table 1 —
`search_knowledge` masih 0 kasus eksplisit, dan kombinasi ASTM yang tersisa
kebanyakan cuma varian imperial dari yang metric-nya sudah ada.
