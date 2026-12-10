import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DESTINO,
  HOSTS_ANTIGUOS,
  NOTICIAS_EXTERNAS,
  NOTICIAS_RETIRADAS,
  POSTS_RETIRADOS,
  REGLAS_HOST_ANTIGUO,
  redireccionesDeHostsAntiguos,
} from '@/config/migracion';
import { BASE_PATH, conBase, htmlConBase, rutaInterna } from '@/config/base-path';
import { siteConfig } from '@/config/site';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');

// La migración del 26-nov-2026: el blog es ianexora.com/blog.
describe('migración a ianexora.com/blog', () => {
  test('la zona vive bajo /blog y la URL pública por defecto es la de NBI', () => {
    assert.equal(BASE_PATH, '/blog');
    assert.match(readFileSync(join(root, 'next.config.ts'), 'utf8'), /basePath: BASE_PATH/);
    if (!process.env.NEXT_PUBLIC_SITE_URL) assert.equal(siteConfig.url, 'https://ianexora.com/blog');
  });

  test('los hosts antiguos redirigen con 301, fuera del base path, solo por su Host', () => {
    assert.deepEqual([...HOSTS_ANTIGUOS], ['kata.ianexora.com', 'blog.ianexora.com', 'www.blog.ianexora.com']);
    const reglas = redireccionesDeHostsAntiguos();
    assert.equal(reglas.length, HOSTS_ANTIGUOS.length * REGLAS_HOST_ANTIGUO.length);
    for (const r of reglas) {
      assert.equal(r.statusCode, 301);
      assert.equal(r.basePath, false);
      assert.equal(r.has[0].type, 'host');
    }
  });

  test('cada destino es absoluto y final: un solo salto', () => {
    for (const r of REGLAS_HOST_ANTIGUO) {
      if (r.destination === NOTICIAS_EXTERNAS) continue;
      assert.match(r.destination, /^https:\/\/ianexora\.com\//, `${r.source} no va a ianexora.com`);
      assert.doesNotMatch(r.destination, /ianexora\.com\/blog\/blog\//, `${r.source} deja un segundo salto`);
    }
    // La última regla es el comodín: nada se queda sin destino.
    assert.equal(REGLAS_HOST_ANTIGUO.at(-1)?.source, '/:path+');
    assert.equal(REGLAS_HOST_ANTIGUO[0].destination, DESTINO);
  });

  test('los tres posts personales salen con 301 y ya no están en content/posts', () => {
    assert.deepEqual(POSTS_RETIRADOS.map((r) => r.source), ['/por-que-hago-esto', '/lo-que-me-cuesta-avanzar', '/bienvenida']);
    const fuentes = REGLAS_HOST_ANTIGUO.map((r) => r.source);
    for (const r of POSTS_RETIRADOS) {
      assert.ok(fuentes.indexOf(`/blog${r.source}`) < fuentes.indexOf('/blog/:path+'), `${r.source} cae en el comodín antes de su regla`);
    }
  });

  test('las noticias diarias salen con 301 a kataivanovych.com/noticias, antes de cualquier comodín', () => {
    assert.equal(NOTICIAS_EXTERNAS, 'https://kataivanovych.com/noticias');
    for (const r of NOTICIAS_RETIRADAS) assert.equal(r.destination, NOTICIAS_EXTERNAS, r.source);
    const fuentes = NOTICIAS_RETIRADAS.map((r) => r.source);
    for (const ruta of ['/noticias', '/noticias/:path+', '/radar', '/tag/radar', '/lecturas']) assert.ok(fuentes.includes(ruta), ruta);
    // Las ediciones fechadas, con un patrón que no atrapa artículos normales.
    const fechadas = NOTICIAS_RETIRADAS.map((r) => r.source.match(/^\/:slug\((.+)\)$/)?.[1]).filter(Boolean) as string[];
    assert.equal(fechadas.length, 3);
    const casa = (slug: string) => fechadas.some((p) => new RegExp(`^${p}$`).test(slug));
    for (const slug of ['noticias-2026-09-23', 'noticia-2026-11-20', 'radar-2026-08-01']) assert.ok(casa(slug), slug);
    for (const slug of ['noticias', 'que-es-rag', 'noticias-de-ia', 'radar-automatico']) assert.ok(!casa(slug), slug);
    // Hosts antiguos: antes de los comodines.
    const host = REGLAS_HOST_ANTIGUO.map((r) => r.source);
    for (const ruta of ['/blog/noticias', '/blog/:slug(noticias-\\d{4}-\\d{2}-\\d{2})', '/noticias', '/radar']) {
      assert.ok(host.indexOf(ruta) >= 0 && host.indexOf(ruta) < host.indexOf('/blog/:path+'), `${ruta} cae en el comodín antes de su regla`);
    }
    const config = readFileSync(join(root, 'next.config.ts'), 'utf8');
    assert.match(config, /\.\.\.NOTICIAS_RETIRADAS\.map/);
    assert.ok(config.indexOf('NOTICIAS_RETIRADAS.map') < config.indexOf('"/blog/:path+"'), 'las noticias van antes del comodín /blog/:path+');
    assert.doesNotMatch(config, /destination: "\/noticias"/, 'nada redirige ya a una /noticias del blog.');
  });

  test('las rutas internas no se escapan de la zona', () => {
    assert.equal(conBase('/api/subscribe'), '/blog/api/subscribe');
    assert.equal(conBase('/blog/x'), '/blog/x');
    assert.equal(conBase('https://ianexora.com/contacto'), 'https://ianexora.com/contacto');
    assert.equal(rutaInterna('/blog/que-es-rag'), '/que-es-rag');
    assert.equal(rutaInterna('/blog'), '/lecturas');
    assert.equal(rutaInterna('/sobre-mi'), 'https://ianexora.com/sobre-katalin-savyuk');
    assert.equal(htmlConBase('<a href="/blog/que-es-rag">x</a><img src="/covers/a.webp">'), '<a href="/blog/que-es-rag">x</a><img src="/blog/covers/a.webp">');
  });
});
