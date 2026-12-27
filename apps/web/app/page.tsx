import Link from "next/link";
import { PixelWindow } from "./components/pixel-window";

const modules = [
  {
    href: "/chat",
    tag: "RAG · CHAT",
    accent: "var(--zinc-blue-bright)",
    label: "Chat",
    desc: "Tanya jawab HDG dengan sitasi AGA/GAA — angka selalu dihitung tool, bukan ditebak model.",
  },
  {
    href: "/tools",
    tag: "CALC · ENGINEERING",
    accent: "var(--kettle-red-bright)",
    label: "Kalkulator",
    desc: "Thickness, durability, reactivity — fungsi murni yang teruji di titik batas standar.",
  },
  {
    href: "/learn",
    tag: "HUB · REFERENCE",
    accent: "var(--steel-400)",
    label: "Knowledge hub",
    desc: "10 artikel proses sampai life-cycle cost, glosarium, dan tabel standar — bersitasi AGA/GAA.",
  },
];

export default function Home() {
  return (
    <main className="flex-1 flex flex-col">
      <section className="border-b border-panel-border">
        <div className="mx-auto grid max-w-4xl items-center gap-8 px-6 py-12 sm:px-10 md:grid-cols-[5fr_6fr]">
          <div>
            <h1
              className="pixel-title text-5xl leading-none text-steel-100 sm:text-6xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Hot Dip Galvanizing <span className="temper-text">AI Assistant</span>
            </h1>
            <p className="mt-5 text-base text-steel-300">
              Knowledge hub dan AI assistant untuk hot dip galvanizing (batch /
              after-fabrication). Sumber: AGA dan GAA.
            </p>
            <Link href="/chat" className="btn-forge mt-6 inline-block px-5 py-2">
              Tanya soal HDG
            </Link>
          </div>
          <PixelWindow>
            <picture>
              <source srcSet="/pixel/dip.png" media="(prefers-reduced-motion: reduce)" />
              <img
                src="/pixel/dip.gif"
                alt="Animasi pixel: crane mencelup balok baja ke kettle seng, lalu inspektur memberi tanda lolos"
                width={181}
                height={96}
                className="pixel-art h-auto w-full"
              />
            </picture>
          </PixelWindow>
        </div>
      </section>

      <section className="mx-auto w-full max-w-4xl flex-1 px-6 py-12 sm:px-10">
        <div className="grid gap-5 sm:grid-cols-3">
          {modules.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="panel-riveted group flex flex-col p-5"
            >
              <span
                className="stamp-label mb-4"
                style={{ color: m.accent }}
              >
                {m.tag}
              </span>
              <h2
                className="text-3xl leading-none text-steel-100"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {m.label}
              </h2>
              <p className="mt-2 flex-1 text-sm text-steel-300">{m.desc}</p>
              <span
                className="mt-4 h-[6px] w-8 transition-all group-hover:w-full"
                style={{ backgroundColor: m.accent }}
              />
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
