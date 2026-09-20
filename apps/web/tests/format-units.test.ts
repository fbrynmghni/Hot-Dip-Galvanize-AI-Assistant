import { describe, it, expect } from "vitest";
import { autoConvertUnits } from "@/lib/format-units";

describe("autoConvertUnits", () => {
  it("menambahkan padanan in di sebelah nilai mm", () => {
    expect(autoConvertUnits("Ketebalan minimum 10 mm untuk kategori ini.")).toBe(
      "Ketebalan minimum 10 mm (≈0.39 in) untuk kategori ini.",
    );
  });

  it("menambahkan padanan mm di sebelah nilai in/inch/inci", () => {
    expect(autoConvertUnits("Tebal 0.5 in")).toBe("Tebal 0.5 in (≈12.7 mm)");
    expect(autoConvertUnits("Tebal 1 inch")).toBe("Tebal 1 inch (≈25.4 mm)");
    expect(autoConvertUnits("Tebal 2 inci")).toBe("Tebal 2 inci (≈50.8 mm)");
  });

  it("menangani koma desimal ala Indonesia", () => {
    expect(autoConvertUnits("tebal 1,5 mm")).toBe("tebal 1,5 mm (≈0.06 in)");
  });

  it("membuang nol trailing hasil konversi", () => {
    expect(autoConvertUnits("25.4 mm")).toBe("25.4 mm (≈1 in)");
  });

  it("tidak dobel-konversi bila sudah ada padanan (≈...)", () => {
    const already = "10 mm (≈0.39 in) sudah pas";
    expect(autoConvertUnits(already)).toBe(already);
  });

  it("tidak salah-match kata yang mengandung 'in' tanpa jadi satuan", () => {
    expect(autoConvertUnits("minimum 5 menit")).toBe("minimum 5 menit");
  });

  it("mengonversi banyak ukuran dalam satu jawaban", () => {
    expect(autoConvertUnits("Plat 10 mm butuh coating lebih tebal dari plat 3 mm.")).toBe(
      "Plat 10 mm (≈0.39 in) butuh coating lebih tebal dari plat 3 mm (≈0.12 in).",
    );
  });

  it("tidak mengubah teks tanpa satuan mm/in", () => {
    expect(autoConvertUnits("Umur coating 40-60 tahun.")).toBe("Umur coating 40-60 tahun.");
  });

  it("tidak salah-match 'in' di kata majemuk berhubung strip", () => {
    expect(autoConvertUnits("tahap 2 in-line inspection")).toBe("tahap 2 in-line inspection");
  });

  it("tidak salah-match 'in' pada idiom rasio 'X in Y'", () => {
    expect(autoConvertUnits("risiko 1 in 500 kasus")).toBe("risiko 1 in 500 kasus");
  });

  it("mengenali satuan huruf besar (case-insensitive)", () => {
    expect(autoConvertUnits("Ketebalan 10 MM cukup")).toBe(
      "Ketebalan 10 MM (≈0.39 in) cukup",
    );
  });
});
