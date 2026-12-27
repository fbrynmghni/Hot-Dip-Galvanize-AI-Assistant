import { afterEach, describe, expect, it, vi } from "vitest";
import { UNKNOWN_CLIENT_KEY, clientKeyFromHeaders, normalizeClientKey } from "@/lib/client-ip";

describe("clientKeyFromHeaders", () => {
  it("memakai cf-connecting-ip, header yang di-overwrite edge", () => {
    expect(clientKeyFromHeaders(new Headers({ "cf-connecting-ip": "203.0.113.5" }))).toBe("203.0.113.5");
  });

  it("jatuh ke true-client-ip bila cf-connecting-ip tidak ada", () => {
    expect(clientKeyFromHeaders(new Headers({ "true-client-ip": "203.0.113.9" }))).toBe("203.0.113.9");
  });

  it("MENGABAIKAN x-forwarded-for sepenuhnya", () => {
    // Lihat lib/client-ip.ts: edge Render meng-append IP asli tanpa menghapus
    // nilai kiriman client, jadi entri paling kiri dikontrol penyerang dan
    // entri paling kanan cuma proxy internal.
    const spoofed = new Headers({ "x-forwarded-for": "fake-bucket-id, 203.0.113.5, 10.0.0.1" });
    expect(clientKeyFromHeaders(spoofed)).toBe(UNKNOWN_CLIENT_KEY);
  });

  it("header tepercaya menang atas x-forwarded-for yang dipalsukan", () => {
    const headers = new Headers({
      "x-forwarded-for": "fake-bucket-id",
      "cf-connecting-ip": "203.0.113.5",
    });
    expect(clientKeyFromHeaders(headers)).toBe("203.0.113.5");
  });

  it("membuang spasi di sekitar nilai header", () => {
    expect(clientKeyFromHeaders(new Headers({ "cf-connecting-ip": "  203.0.113.5  " }))).toBe("203.0.113.5");
  });

  it("fail-closed ke kunci bersama tanpa header tepercaya", () => {
    expect(clientKeyFromHeaders(new Headers())).toBe(UNKNOWN_CLIENT_KEY);
  });

  it("menghormati daftar header tepercaya kustom", () => {
    const headers = new Headers({ "x-custom-ip": "203.0.113.7", "cf-connecting-ip": "203.0.113.5" });
    expect(clientKeyFromHeaders(headers, ["x-custom-ip"])).toBe("203.0.113.7");
  });
});

describe("normalizeClientKey", () => {
  it("melipat IPv6 ke prefix /64", () => {
    // Satu /64 yang ter-routing itu standar di VM cloud dan IPv6 rumahan.
    // Tanpa pelipatan ini tiap alamat jadi bucket sendiri dan limiter tak
    // pernah menyala.
    expect(normalizeClientKey("2001:db8:1:2:3:4:5:6")).toBe("2001:db8:1:2::/64");
    expect(normalizeClientKey("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:1:2::/64");
  });

  it("memperlakukan seluruh /64 sebagai satu pemanggil", () => {
    const a = normalizeClientKey("2001:db8:1:2::1");
    const b = normalizeClientKey("2001:db8:1:2:ffff:ffff:ffff:ffff");
    expect(a).toBe(b);
  });

  it("membedakan /64 yang berbeda", () => {
    expect(normalizeClientKey("2001:db8:1:2::1")).not.toBe(normalizeClientKey("2001:db8:1:3::1"));
  });

  it("menormalkan nol di depan dan huruf besar", () => {
    // Tanpa normalisasi, memvariasikan nol di depan saja sudah cukup untuk
    // bikin kunci baru.
    expect(normalizeClientKey("2001:0db8:0001:0002::1")).toBe("2001:db8:1:2::/64");
    expect(normalizeClientKey("2001:DB8:1:2::1")).toBe("2001:db8:1:2::/64");
  });

  it("memperlebar :: di posisi mana pun", () => {
    expect(normalizeClientKey("::1")).toBe("0:0:0:0::/64");
    expect(normalizeClientKey("2001:db8::")).toBe("2001:db8:0:0::/64");
  });

  it("membuang zone id", () => {
    expect(normalizeClientKey("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
  });

  it("membiarkan IPv4 utuh -- /32 sudah satu pelanggan", () => {
    expect(normalizeClientKey("203.0.113.5")).toBe("203.0.113.5");
  });

  it("membiarkan IPv4-mapped dan nilai non-IP apa adanya", () => {
    expect(normalizeClientKey("::ffff:203.0.113.5")).toBe("::ffff:203.0.113.5");
    expect(normalizeClientKey("bukan-ip")).toBe("bukan-ip");
    expect(normalizeClientKey("1:2:3::4::5")).toBe("1:2:3::4::5");
  });

  it("dipakai oleh clientKeyFromHeaders", () => {
    const headers = new Headers({ "cf-connecting-ip": "2001:db8:1:2:dead:beef:0:1" });
    expect(clientKeyFromHeaders(headers)).toBe("2001:db8:1:2::/64");
  });
});

describe("peringatan header tepercaya hilang", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  /** State peringatan hidup selama modul, jadi tiap test butuh modul segar. */
  async function freshModule() {
    vi.resetModules();
    return import("@/lib/client-ip");
  }

  it("memperingatkan sekali saja, bukan tiap request", async () => {
    const { clientKeyFromHeaders: fresh } = await freshModule();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    for (let i = 0; i < 5; i++) fresh(new Headers());

    // Ini hot path: satu baris menandai kondisi yang berlaku untuk SEMUA
    // request, jadi mengulanginya per request cuma membanjiri log.
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("cf-connecting-ip");
  });

  it("tidak memperingatkan saat header tepercaya ada", async () => {
    const { clientKeyFromHeaders: fresh } = await freshModule();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    fresh(new Headers({ "cf-connecting-ip": "203.0.113.5" }));

    expect(warn).not.toHaveBeenCalled();
  });
});
