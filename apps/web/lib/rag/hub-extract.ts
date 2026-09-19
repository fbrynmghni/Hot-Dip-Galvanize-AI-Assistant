/**
 * Ekstraksi chunk RAG dari HTML hasil render artikel /learn (lihat
 * scripts/index-hub-content.ts). Bukan crawler pihak ketiga -- ini konten
 * yang kita tulis sendiri, jadi tidak ada gate legal/robots di sini. Tapi
 * aturan #9 & #11 CLAUDE.md tetap berlaku: setiap chunk yang di-index harus
 * membawa sitasi AGA/GAA yang nyata, bukan diarang. Karena itu bagian
 * artikel tanpa <Cite> (mis. blok Misconception yang cuma komentar editorial
 * tanpa sitasi langsung) SENGAJA dilewati, bukan dipaksa diberi atribusi.
 *
 * Blok yang disurvei adalah setiap elemen tingkat atas di dalam artikel --
 * baik <section> dari komponen `Section`, maupun <div> dari `SafetyNote` /
 * `Misconception` (keduanya juga bisa membawa <Cite>, lihat design.tsx
 * SafetyNote venting -- itu justru konten keselamatan kritis per aturan #8).
 */

import * as cheerio from "cheerio";

export interface HubChunkDraft {
  source: "AGA" | "GAA";
  url: string;
  title: string;
  section: string;
  text: string;
}

const CITE_SELECTOR = 'a[aria-label^="Sumber "]';
const HEADING_FALLBACK_SELECTOR = "p.stamp-label";

/**
 * `articleHtml` adalah HTML hasil `renderToStaticMarkup(<Article />)` --
 * fragment tanpa satu root element (React Fragment), karena itu dibungkus
 * satu div sementara di sini supaya "elemen tingkat atas" bisa diselect
 * dengan pasti terlepas dari detail internal cheerio soal fragment root.
 */
export function extractCitedChunks(articleHtml: string): HubChunkDraft[] {
  const $ = cheerio.load(`<div id="__root">${articleHtml}</div>`);
  const drafts: HubChunkDraft[] = [];

  $("#__root")
    .children()
    .each((_, blockEl) => {
      const $block = $(blockEl);

      const citations = new Map<string, { source: "AGA" | "GAA"; url: string; title: string }>();
      $block.find(CITE_SELECTOR).each((__, a) => {
        const $a = $(a);
        const href = $a.attr("href");
        const org = $a.text().trim();
        const note = $a.attr("title");
        if (!href || !note || (org !== "AGA" && org !== "GAA")) return;
        citations.set(href, { source: org, url: href, title: note });
      });

      // Tidak ada sitasi nyata di blok ini -- jangan mengarang atribusi
      // (aturan #11), lewati saja.
      if (citations.size === 0) return;

      const heading =
        $block.find("h2").first().text().trim() ||
        $block.find(HEADING_FALLBACK_SELECTOR).first().text().replace(/^[^\p{L}]*/u, "").trim();

      // $block tidak dibaca lagi setelah ini (heading & citations sudah
      // diekstrak ke atas jadi nilai JS biasa), jadi aman dimutasi langsung
      // tanpa clone.
      $block.find(CITE_SELECTOR).remove();
      $block.find("h2, " + HEADING_FALLBACK_SELECTOR).remove();
      const text = $block.text().replace(/\s+/g, " ").trim();
      if (!text) return;

      for (const citation of citations.values()) {
        drafts.push({ source: citation.source, url: citation.url, title: citation.title, section: heading, text });
      }
    });

  return drafts;
}
