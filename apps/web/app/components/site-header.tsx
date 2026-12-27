import Link from "next/link";
import { Robot } from "./robot";

const NAV = [
  { href: "/chat", label: "Chat" },
  { href: "/tools", label: "Kalkulator" },
  { href: "/learn", label: "Knowledge Hub" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 bg-steel-950">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-4 px-6 py-3 sm:px-10">
        <Link href="/" className="flex items-center gap-2">
          <Robot className="w-[26px]" />
          <span
            className="pixel-title text-3xl leading-none text-steel-100"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Galva<span className="temper-text">AI</span>
          </span>
          <span className="stamp-label hidden sm:inline">HDG assistant</span>
        </Link>
        <nav className="-mx-2 flex items-center gap-1 sm:mx-0">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="pixel-ui px-2 py-1 text-steel-300 hover:bg-kettle-red hover:text-steel-950 sm:px-3"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="temper-bar" />
    </header>
  );
}
