import type { APIRoute } from "astro";
import { getLegalDocument } from "../lib/legal/legal-repository";
import { getAllPageMeta } from "../lib/pageMeta/page-meta-repository";

/**
 * A literal /sitemap.xml listing exactly the published, indexable pages
 * (spec 003 FR-SEO-008, kept by spec 006 FR-SEO6-002/003). Only routes with an
 * indexable pageMeta entry are listed, so redirects, the 404 page, the result
 * pages and unpublished Spanish pages never appear. Imprint, Privacy and Terms
 * appear once getLegalDocument() resolves for them, the same gate the footer
 * uses (spec 003 R5).
 */
export const GET: APIRoute = async ({ site }) => {
  const routes = (await getAllPageMeta())
    .filter((entry) => entry.indexable)
    .map((entry) => entry.route);

  for (const kind of ["imprint", "privacy", "terms"] as const) {
    if (await getLegalDocument(kind)) routes.push(`/${kind}`);
  }

  const urls = routes
    .map((route) => `  <url><loc>${new URL(route, site).href}</loc></url>`)
    .join("\n");

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(body, {
    headers: { "Content-Type": "application/xml" },
  });
};
