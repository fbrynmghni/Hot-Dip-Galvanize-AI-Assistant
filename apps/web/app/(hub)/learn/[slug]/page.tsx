import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ARTICLES, COMPONENTS, getArticleMeta } from "../_registry";
import { ArticleHeader, ArticleFooter } from "../_components/article-shell";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meta = getArticleMeta(slug);
  if (!meta) return {};
  return { title: `${meta.title} — GalvaAI`, description: meta.dek };
}

export default async function LearnArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = getArticleMeta(slug);
  const Article = COMPONENTS[slug];
  if (!meta || !Article) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 sm:px-10">
      <ArticleHeader tag={meta.tag} title={meta.title} dek={meta.dek} />
      <Article />
      <ArticleFooter />
    </main>
  );
}
