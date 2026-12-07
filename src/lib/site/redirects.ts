/**
 * Every redirect, in one list (FR-GEN6-002, Assumption A-ES). Astro's
 * `redirects` option reads it (astro.config.mjs). In a static build Astro
 * writes a forwarding page, not a real 301/302; the host's rules are written
 * from this same list when the site is deployed
 * (specs/006-site-restructure/research.md R4).
 */
export interface Redirect {
  status: 301 | 302;
  destination: string;
}

export const REDIRECTS: Record<string, Redirect> = {
  // old content pages, permanently
  "/invest": { status: 301, destination: "/capital" },
  "/land": { status: 301, destination: "/capital" },
  "/beef": { status: 301, destination: "/markets" },
  // old Spanish pages, temporarily, until each Spanish page exists again
  "/es": { status: 302, destination: "/" },
  "/es/invest": { status: 302, destination: "/capital" },
  "/es/land": { status: 302, destination: "/capital" },
  "/es/beef": { status: 302, destination: "/markets" },
  "/es/about": { status: 302, destination: "/about" },
  "/es/contact": { status: 302, destination: "/contact" },
};
