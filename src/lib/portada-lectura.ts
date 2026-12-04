import { ACTIVOS, activosDestacados, type ActivoResuelto } from "@/lib/catalogo";
import { construirPortada, type Portada } from "@/lib/portada-home";
import { getPostsByEstante, type Post } from "@/lib/posts";

/**
 * The front page, read from what is published.
 *
 * Everything that decides is in src/lib/portada-home.ts. This file only hands
 * it the collections, already read by the content build (velite.config.ts), so
 * nothing here opens a file: the home revalidates at runtime, where
 * content/posts is not guaranteed to be.
 */

export type PortadaLeida = Portada<Post, ActivoResuelto>;

export function leerPortada(): PortadaLeida {
  return construirPortada({
    reflexiones: getPostsByEstante("reflexiones"),
    guias: getPostsByEstante("guias"),
    otras: [
      ...getPostsByEstante("sistemas"),
      ...getPostsByEstante("pruebas"),
      ...getPostsByEstante("notas"),
    ],
    sistemas: getPostsByEstante("sistemas"),
    activos: ACTIVOS,
    destacados: activosDestacados(),
  });
}
