import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sitemap from '@/app/sitemap';
import { allPosts, getPostsByEstante, tienePaginaViva, zonasConContenido } from '@/lib/posts';
import { ESTANTE_KEYS, RUTA_POR_ESTANTE } from '@/config/taxonomy';
import { metadataDePost } from '@/lib/seo';
import { ROBOTS_GOOGLE, siteConfig } from '@/config/site';
import { publicUrlFor } from '../scripts/seo/indexnow-urls.mjs';

/**
 * Qué entra en el índice de un buscador.
 *
 * Todo lo publicado está escrito a mano y se indexa: las piezas automáticas
 * (las noticias diarias, que eran `noindex` hasta que alguien las revisaba)
 * salieron del blog el 27-nov-2026. El sitemap, IndexNow y la metadata de cada
 * página tienen que decir lo mismo.
 */
const root = fileURLToPath(new URL('..', import.meta.url));
const source = (file: string) => readFileSync(join(root, file), 'utf8');

describe('qué se indexa', () => {
  test('ninguna pieza redefine robots, y cada una declara su canónica', () => {
    assert.ok(allPosts.length > 0);
    for (const post of allPosts) {
      const meta = metadataDePost(post);
      assert.equal('robots' in meta, false, `${post.slug} redefine robots.`);
      assert.equal(meta.alternates?.canonical, post.permalink, post.slug);
    }
  });

  test('la página del artículo emite exactamente esa metadata', () => {
    assert.match(source('src/app/[slug]/page.tsx'), /return post \? metadataDePost\(post\) : \{\};/);
  });

  test('el sitemap lista cada post publicado, y nada de las noticias que se fueron', () => {
    const urls = new Set(sitemap().map((entry) => entry.url));
    for (const post of allPosts) {
      assert.ok(urls.has(`${siteConfig.url}${post.permalink}`), `${post.slug} falta en el sitemap.`);
    }
    for (const url of urls) {
      assert.doesNotMatch(url, /\/(noticias|noticia|radar)(\/|-|$)/, `${url}: las noticias ya no viven aquí.`);
    }
  });

  test('IndexNow anuncia lo mismo que el sitemap lista', () => {
    const dir = join(root, 'content/posts');
    const publicos = new Map(allPosts.map((post) => [post.slug, post]));
    for (const name of readdirSync(dir).filter((file) => file.endsWith('.mdx'))) {
      const slug = name.replace(/\.mdx$/, '');
      const anunciada = publicUrlFor(`content/posts/${name}`, readFileSync(join(dir, name), 'utf8'));
      const post = publicos.get(slug);
      const esperada = post ? post.permalink : null;
      assert.equal(anunciada, esperada, `${name}: IndexNow y el sitio no coinciden.`);
    }
  });

  test('IndexNow lee el frontmatter de verdad', () => {
    const fm = (lines: string[]) => `---\n${lines.join('\n')}\n---\n\nTexto.\n`;
    assert.equal(publicUrlFor('content/posts/x.mdx', fm(['formato: nota', 'draft: true'])), null);
    assert.equal(publicUrlFor('content/posts/x.mdx', fm(['formato: nota', 'draft: false'])), '/x');
    assert.equal(publicUrlFor('content/newsletters/2026-10-a.md', fm(['sent: false'])), null);
    assert.equal(publicUrlFor('content/newsletters/2026-10-a.md', fm(['sent: true'])), '/newsletter/2026-10-a');
    assert.equal(publicUrlFor('src/app/page.tsx', 'export default 1'), null);
  });

  test('la página de un estante existe solo mientras hay algo en él', () => {
    // /guias y /reflexiones sin piezas serían un listado vacío e indexable.
    const urls = new Set(sitemap().map((entry) => entry.url));
    for (const estante of ['guias', 'reflexiones'] as const) {
      const hayPiezas = getPostsByEstante(estante).length > 0;
      assert.equal(zonasConContenido().includes(estante), hayPiezas, estante);
      assert.equal(tienePaginaViva(estante), hayPiezas, estante);
      assert.equal(urls.has(`${siteConfig.url}${RUTA_POR_ESTANTE[estante]}`), hayPiezas, `${estante}: el sitemap y el contenido no dicen lo mismo.`);
    }
    // Vacío responde 404: el listado no se pinta sin piezas.
    assert.match(source('src/components/content/estante-pagina.tsx'), /if \(posts\.length === 0\) notFound\(\);/);
    // Un estante que solo es un filtro del archivo no tiene página que enlazar.
    for (const estante of ESTANTE_KEYS) {
      if (RUTA_POR_ESTANTE[estante] === '/blog') assert.equal(tienePaginaViva(estante), false, estante);
    }
    assert.equal(tienePaginaViva('sistemas'), true);
  });

  test('lo indexable pide a Google la vista previa grande, la que usa Discover', () => {
    assert.equal(ROBOTS_GOOGLE['max-image-preview'], 'large');
    assert.match(source('src/app/layout.tsx'), /robots:\s*\{\s*index:\s*true,\s*follow:\s*true,\s*googleBot:\s*ROBOTS_GOOGLE\s*\}/);
  });

  test('la home declara su propia canónica', () => {
    assert.match(source('src/app/page.tsx'), /alternates:\s*\{\s*\.\.\.feedAlternates,\s*canonical:\s*siteConfig\.url\s*\}/);
  });
});
