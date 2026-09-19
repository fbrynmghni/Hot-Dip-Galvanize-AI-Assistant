import Link from "next/link";

export function ArticleHeader({
  tag,
  title,
  dek,
}: {
  tag: string;
  title: string;
  dek: string;
}) {
  return (
    <>
      <p className="stamp-label mb-2">{tag}</p>
      <h1
        className="mb-3 text-2xl font-semibold uppercase tracking-wide text-steel-100 sm:text-3xl"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {title}
      </h1>
      <p className="mb-6 max-w-2xl text-base text-steel-300">{dek}</p>
      <div className="temper-bar mb-8 w-16" />
    </>
  );
}

// Header standar untuk halaman-halaman hub non-artikel (/learn, /glossary,
// /sources) -- ArticleHeader di atas dipakai khusus untuk artikel /learn/[slug]
// yang deknya selalu teks polos, sedangkan halaman-halaman ini butuh deskripsi
// dengan <Link>/<a> tertanam sehingga menerima children, bukan string dek.
export function HubPageHeader({
  tag,
  title,
  children,
}: {
  tag: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <p className="stamp-label mb-2">{tag}</p>
      <h1
        className="mb-2 text-2xl font-semibold uppercase tracking-wide text-steel-100"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {title}
      </h1>
      <p className="mb-8 max-w-2xl text-sm text-steel-300">{children}</p>
    </>
  );
}

export function Section({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-10">
      <h2
        className="mb-3 text-lg font-semibold uppercase tracking-wide text-steel-100"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {heading}
      </h2>
      <div className="space-y-4 text-sm leading-relaxed text-steel-300">{children}</div>
    </section>
  );
}

export function SafetyNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-5 border-l-4 border-l-hazard-yellow bg-steel-900/60 p-4 text-sm leading-relaxed text-steel-100">
      <p className="stamp-label mb-1.5 text-hazard-yellow">⚠ Keselamatan</p>
      {children}
    </div>
  );
}

export function Misconception({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-5 border-l-4 border-l-zinc-blue-bright bg-steel-900/60 p-4 text-sm leading-relaxed text-steel-100">
      <p className="stamp-label mb-1.5 text-zinc-blue-bright">Sering disalahpahami</p>
      {children}
    </div>
  );
}

export function ArticleFooter() {
  return (
    <div className="panel-riveted mt-4 border-l-4 border-l-steel-400 p-4 text-xs leading-relaxed text-steel-400">
      Konten edukatif untuk membantu memahami HDG — bukan pengganti spesifikasi proyek,
      standar resmi, atau keputusan inspector berwenang. Angka standar di GalvaAI masih{" "}
      <code className="text-hazard-yellow">unverified</code> — jangan dipakai sebagai dasar
      keputusan inspeksi. Daftar sumber lengkap ada di{" "}
      <Link href="/sources" className="underline decoration-dotted hover:text-steel-100">
        /sources
      </Link>
      .
    </div>
  );
}
