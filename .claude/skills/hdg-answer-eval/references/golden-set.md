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

Prioritas, dari yang paling berisiko. Status per 2026-09-21 (123/150):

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
   85 dari 123 kasus setelah batch 6, plus 2 compare_thickness_standards,
   6 estimate_durability, 7 screen_steel_reactivity) — `search_knowledge`
   juga masih 0 kasus tool-call eksplisit, lihat poin 6.
1. **Belum digarap** — satu kasus per sel Table 1 ASTM yang nilainya berubah
   di edisi 2024. Butuh sumber pembanding edisi lama (belum ada di repo ini;
   config hanya menyimpan edisi -24) sebelum bisa ditulis tanpa menebak.
2. **Hampir tuntas untuk kombinasi bernilai tinggi** (id 21-37 batch 2, id
   52-75 batch 3, id 76-90 batch 4, id 105-123 batch 6) — semua titik
   TRANSISI (nilai grade berubah) di Table 1 sekarang punya kasus metric
   ATAU imperial untuk minimal satu kategori yang benar-benar berubah di
   titik itu, termasuk versi imperial STRIP_BAR/PLATE/PIPE_TUBING di titik
   awal (0,0625in/0,125in) dan titik transisi WIRE/REINFORCING_BAR/
   FORGINGS_CASTINGS yang sebelumnya cuma metric. **Sisa** (~10-15 kasus,
   SEMUA diminishing-returns tinggi): versi imperial dari "unchanged trap"
   yang metric-nya sudah dikonfirmasi (STRIP_BAR/PLATE/PIPE_TUBING di R3/R4
   & R4/R5 — nilainya SAMA di kedua sisi rentang, jadi versi imperial cuma
   mengulang kesimpulan yang sama tanpa menguji jalur kode baru), dan
   REINFORCING_BAR/FORGINGS_CASTINGS di titik NOT_DEFINED awal (R1) yang
   belum ditest imperial (tetap null, risiko regresi rendah). ISO 1,5/3/6mm
   & AS/NZS 1,5/3/6mm sudah lengkap. **Jangan lanjutkan prioritas ini lagi
   tanpa alasan spesifik** — nilai marjinalnya sudah sangat kecil; poin 0
   (keseimbangan tool) dan search_knowledge (poin 6) jauh lebih bernilai
   untuk sisa ~27 kasus menuju 150.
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
   dan satu kasus sepenuhnya di luar domain. **Belum, dan PALING BERNILAI
   untuk sesi berikutnya**: (a) kasus konteks lemah yang harus berlabel
   "informasi terbatas" (mis. aplikasi subsea/immersion di luar cakupan
   ISO 9223 atmospheric), dan (b) `search_knowledge` (tool re-query RAG) —
   satu-satunya tool produksi yang masih 0 kasus golden set sama sekali
   (lihat poin 0). Keduanya SENGAJA belum ditulis untuk alasan yang sama:
   tidak ada anchor wording pasti di system-prompt.ts (search_knowledge
   dipanggil murni atas kebijakan model, bukan aturan eksplisit) dan
   `mustInclude`/`expectedTool` yang ditulis tanpa kalibrasi = menebak,
   melanggar CLAUDE.md aturan #11. **Prasyarat sebelum menulis kasus ini**:
   jalankan `npm run eval` (atau minimal beberapa kasus lewat `--id=`)
   sungguhan (biaya API OpenAI nyata — minta izin user dulu, lihat
   preferensi konservatif soal spend eksternal) untuk melihat wording &
   perilaku tool-call sebenarnya, baru tulis `mustInclude`/`expectedToolInput`
   berdasarkan hasil itu, bukan tebakan.

Sisa terbesar (~15-20 kasus) untuk melengkapi kombinasi ASTM sekarang
diminishing-returns tinggi (lihat poin 2) — jangan tambah lagi di sana
tanpa alasan kuat. Prioritas #0 (keseimbangan tool) dan #6 (search_knowledge
+ konteks lemah) adalah jalur dengan nilai regresi tertinggi untuk sisa
menuju 150, tapi #6 butuh run eval nyata dulu (lihat prasyarat di atas) —
bukan sesuatu yang bisa ditulis tanpa kalibrasi seperti batch ASTM.
