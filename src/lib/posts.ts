import { posts, type Post } from "#site/content";
import { ESTANTE_POR_FORMATO, RUTA_POR_ESTANTE, type Estante } from "@/config/taxonomy";
import { SECTOR_KEYS, sectorDeEtiqueta, type Sector } from "@/config/sectores";

export type { Post };

/**
 * Public posts: not draft, not premium (premium is gated to members in Fase 3),
 * sorted by date descending. This is the single source for every public surface
 * (listing, post page, sitemap, RSS) so gating is enforced server-side everywhere.
 */
export const allPosts: Post[] = [...posts]
  .filter((post) => !post.draft && !post.premium)
  .sort((a, b) => +new Date(b.date) - +new Date(a.date));

export function getPost(slug: string): Post | undefined {
  return allPosts.find((post) => post.slug === slug);
}

export function getAllTags(): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const post of allPosts) {
    for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function getPostsByTag(tag: string): Post[] {
  return allPosts.filter((post) => post.tags.includes(tag));
}

/** The shelf a post lives on. Derived from `formato`; see config/taxonomy. */
export function estanteDe(post: Pick<Post, "formato">): Estante {
  return ESTANTE_POR_FORMATO[post.formato];
}

/**
 * Everything written by hand: the archive, the main feed, the home. Since the
 * daily news left (27-nov-2026) that is every public post; the name stays
 * because the surfaces that list "the editorial posts" read it.
 */
export function getEditoriales(): Post[] {
  return allPosts;
}

export function getPostsByEstante(estante: Estante): Post[] {
  return allPosts.filter((post) => estanteDe(post) === estante);
}

/**
 * The shelves whose page only exists once something is on them (/guias,
 * /reflexiones answer 404 while empty). Everything that links to a shelf's
 * page or lists it — the sitemap, /llms.txt, the archive — asks here first.
 */
const ZONAS_CONDICIONALES: readonly Estante[] = ["guias", "reflexiones"];

export function zonasConContenido(): Estante[] {
  return ZONAS_CONDICIONALES.filter((estante) => getPostsByEstante(estante).length > 0);
}

/** Whether a shelf's own page can be linked: it has one, and it is not a 404. */
export function tienePaginaViva(estante: Estante): boolean {
  if (RUTA_POR_ESTANTE[estante] === "/lecturas") return false;
  return !ZONAS_CONDICIONALES.includes(estante) || getPostsByEstante(estante).length > 0;
}

/**
 * Posts to keep reading after `post`: ranked by shared tags, newest first on
 * ties, padded with recent posts when tag overlap runs out.
 */
export function getRelatedPosts(post: Post, limit = 3): Post[] {
  const candidates = getEditoriales().filter((p) => p.slug !== post.slug);
  const scored = candidates
    .map((p) => ({
      post: p,
      score: p.tags.filter((tag) => post.tags.includes(tag)).length,
    }))
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.post);
}

/** The sector a post belongs to, if one of its tags names one. */
export function sectorDePost(post: Pick<Post, "tags">): Sector | undefined {
  for (const tag of post.tags) {
    const sector = sectorDeEtiqueta(tag);
    if (sector) return sector;
  }
  return undefined;
}

/** Published editorial posts in a sector, newest first. */
export function getPostsBySector(sector: Sector): Post[] {
  return getEditoriales().filter((post) => sectorDePost(post) === sector);
}

/**
 * Sectors that already have at least one published article. An empty vertical
 * has no page — the same rule as /guias and /reflexiones.
 */
export function sectoresConContenido(): Sector[] {
  return SECTOR_KEYS.filter((sector) => getPostsBySector(sector).length > 0);
}
