/**
 * What the front page shows, decided from what is published and nothing else.
 *
 * The page has two zones (what is signed, the workshop). Every block is null
 * or empty when there is nothing real to put in it, and the page renders no
 * heading over an empty block: four withdrawn redesigns had sections that
 * existed before their content did.
 *
 * The daily news zone left on 27-nov-2026: this is the blog of Nexora Business
 * Intelligence and the news lives on kataivanovych.com (next.config.ts sends
 * the old news URLs there).
 *
 * `faltan` is the same idea turned on the page itself: what is missing for it
 * to deserve being the home. It has to stay empty: tests/portada-home.test.ts
 * fails the build if a zone's minimum is lost.
 *
 * Pure: plain objects in, plain objects out. The reading of collections is
 * src/lib/portada-lectura.ts; tests/portada-home.test.ts runs this with
 * made-up posts.
 */

export const MAX_LECTURAS = 3;
export const MAX_SISTEMAS = 2;

/** What the page needs to be the home. Counts of published things. */
export const MINIMOS = { reflexiones: 3, activos: 3 } as const;

export type PortadaPost = { slug: string; date: string };

export type Portada<P, A> = {
  /** Every published hand-written editorial piece, newest first. */
  firmadas: P[];
  /** The newest signed reading. */
  lecturas: P[];
  taller: { activos: A[]; totalActivos: number; sistemas: P[]; totalSistemas: number } | null;
  /** What is missing for this page to deserve being the home; empty when nothing is. */
  faltan: string[];
};

export function construirPortada<P extends PortadaPost, A>({
  reflexiones,
  guias,
  otras,
  sistemas,
  activos,
  destacados,
}: {
  /** Newest first, each list. */
  reflexiones: readonly P[];
  guias: readonly P[];
  /** Signed shelves beyond reflections and guides: systems, tests and notes. */
  otras: readonly P[];
  sistemas: readonly P[];
  /** Every installable asset, and the short sample a listing shows. */
  activos: readonly A[];
  destacados: readonly A[];
}): Portada<P, A> {
  const firmadas = [...reflexiones, ...guias, ...otras].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  const faltan: string[] = [];
  if (reflexiones.length < MINIMOS.reflexiones) {
    faltan.push(`Reflexiones: ${reflexiones.length} de ${MINIMOS.reflexiones}.`);
  }
  if (activos.length < MINIMOS.activos) {
    faltan.push(`Activos instalables en el catálogo: ${activos.length} de ${MINIMOS.activos}.`);
  }

  return {
    firmadas,
    lecturas: firmadas.slice(0, MAX_LECTURAS),
    taller:
      activos.length > 0 || sistemas.length > 0
        ? {
            activos: [...destacados],
            totalActivos: activos.length,
            sistemas: sistemas.slice(0, MAX_SISTEMAS),
            totalSistemas: sistemas.length,
          }
        : null,
    faltan,
  };
}
