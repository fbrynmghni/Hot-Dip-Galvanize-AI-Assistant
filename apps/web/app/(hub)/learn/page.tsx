import Link from "next/link";
import { ARTICLES } from "./_registry";
import { HubPageHeader } from "./_components/article-shell";

export default function LearnIndexPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10 sm:px-10">
      <HubPageHeader tag="HUB · REFERENCE" title="Knowledge hub">
        Sepuluh artikel dari proses sampai life-cycle cost — bersitasi ke AGA dan GAA, angka
        standar dibaca dari config yang sama dengan kalkulator. Lihat juga{" "}
        <Link href="/glossary" className="underline decoration-dotted hover:text-steel-100">
          glosarium
        </Link>{" "}
        dan{" "}
        <Link href="/sources" className="underline decoration-dotted hover:text-steel-100">
          daftar sumber
        </Link>
        .
      </HubPageHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        {ARTICLES.map((a) => (
          <Link
            key={a.slug}
            href={`/learn/${a.slug}`}
            className="panel-riveted group flex flex-col p-5 transition-colors hover:border-steel-400"
          >
            <span className="stamp-label mb-3 text-steel-400">{a.tag}</span>
            <h2
              className="text-lg font-semibold uppercase tracking-wide text-steel-100"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {a.title}
            </h2>
            <p className="mt-2 flex-1 text-sm text-steel-300">{a.dek}</p>
            <p className="stamp-label mt-4 text-steel-400">{a.persona}</p>
            <span className="mt-3 h-[2px] w-8 bg-zinc-blue-bright transition-all group-hover:w-full" />
          </Link>
        ))}
      </div>
    </main>
  );
}
