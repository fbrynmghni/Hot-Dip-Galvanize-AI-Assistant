import { describe, expect, it } from "vitest";
import { readIntEnv } from "@/lib/env";

describe("readIntEnv", () => {
  it("memakai default bila env tidak diset atau kosong", () => {
    expect(readIntEnv("X", 8, { min: 0 }, {})).toBe(8);
    expect(readIntEnv("X", 8, { min: 0 }, { X: "   " })).toBe(8);
  });

  it("menghormati 0 secara eksplisit, tidak jatuh ke default", () => {
    // CHAT_RATE_LIMIT=0 adalah cara operator memblokir endpoint saat insiden;
    // `Number(x) || default` akan mengembalikannya jadi 8 tanpa suara.
    expect(readIntEnv("X", 8, { min: 0 }, { X: "0" })).toBe(0);
  });

  it("melempar untuk nilai yang tidak bisa diparse", () => {
    expect(() => readIntEnv("X", 8, { min: 0 }, { X: "delapan" })).toThrow(/X harus bilangan bulat/);
  });

  it("melempar untuk nilai di bawah minimum", () => {
    expect(() => readIntEnv("X", 8, { min: 1 }, { X: "0" })).toThrow(/>= 1/);
    expect(() => readIntEnv("X", 8, { min: 0 }, { X: "-1" })).toThrow(/>= 0/);
  });

  it("melempar untuk nilai pecahan", () => {
    expect(() => readIntEnv("X", 8, { min: 0 }, { X: "1.5" })).toThrow(/bilangan bulat/);
  });
});
