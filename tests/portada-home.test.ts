import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sitemap from '@/app/sitemap';
import { hasOwnSignupForm, navLinks, siteConfig } from '@/config/site';
import { RUTA_POR_ESTANTE, type Estante } from '@/config/taxonomy';
import { MAX_LECTURAS, MAX_SISTEMAS, MINIMOS, construirPortada } from '@/lib/portada-home';
import { leerPortada } from '@/lib/portada-lectura';
import { tienePaginaViva } from '@/lib/posts';

/**
 * La portada: qué enseña con lo publicado, y qué se calla.
 *
 * Cuatro rediseños retirados tenían secciones que existían antes que su
 * contenido. Aquí cada bloque sale de lo publicado y, sin nada real que poner,
 * no existe: ni lista vacía ni título. Lo que se prueba es eso y la condición
 * con la que esta página es la home: que no le falte nada. Si una zona baja de
 * su mínimo, la build falla aquí en vez de publicar una portada hueca. (Las
 * noticias diarias y sus tríadas salieron del blog el 27-nov-2026.)
 */
const root = fileURLToPath(new URL('..', import.meta.url));
const source = (file: string) => readFileSync(join(root, file), 'utf8');

type Post = { slug: string; permalink: string; title: string; description: string; date: string };
type Item = { id: string };

const post = (slug: string, date: string): Post => ({ slug, permalink: `/blog/${slug}`, title: slug, description: '', date });

function portada(over: Partial<Parameters<typeof construirPortada<Post, Item>>[0]> = {}) {
  return construirPortada<Post, Item>({
    reflexiones: [],
    guias: [],
    otras: [],
    sistemas: [],
    activos: [],
    destacados: [],
    ...over,
  });
}

describe('sin contenido no hay bloque', () => {
  test('un sitio vacío da una portada vacía, y dice qué le falta', () => {
    const vacia = portada();
    assert.deepEqual(vacia.firmadas, []);
    assert.deepEqual(vacia.lecturas, []);
    assert.equal(vacia.taller, null);
    assert.equal(vacia.faltan.length, 2);
  });

  test('el componente no pinta un título sobre un bloque vacío', () => {
    const componente = source('src/components/portada/portada.tsx');
    for (const guarda of [
      'activos.length > 0 ? (',
      'firmadas.length > 1 ? <PuertaLecturas',
      'PUBLICACIONES_LINKEDIN.length > 0 ? <PuertaLinkedIn',
      'if (!episodio) return null;',
    ]) {
      assert.ok(componente.includes(guarda), `Falta la guarda «${guarda}».`);
    }
    assert.doesNotMatch(componente, /NoticiaDelDia|PuertaNoticias|NoticiasFiltro|\/noticias/, 'las noticias salieron de la portada.');
    assert.ok(componente.indexOf('<Destacado') < componente.indexOf('<RegaloSemana'));
    assert.ok(componente.indexOf('<RegaloSemana') < componente.indexOf('<PuertaLecturas'));
    assert.ok(componente.indexOf('<PuertaLecturas') < componente.indexOf('<div className="grid items-stretch gap-6 lg:grid-cols-2">'));
    assert.ok(componente.indexOf('<ArchivoRegalos') < componente.indexOf('<QuienEscribe'));
    assert.match(componente, /const MAX_FIRMADAS = 7;/);
    assert.match(componente, /firmadas\.slice\(1, 7\)/);
    assert.match(componente, /<span>Primicia<\/span>/);
    assert.match(componente, /titulo="Catálogo"/);
    assert.match(componente, /entradilla="Guías, casos, notas y reflexiones, con sus números y con lo que falló\."/);
    assert.match(componente, /El regalo de esta semana/);
    assert.match(componente, /line-clamp-2/);
    assert.match(componente, /gift-thumbnail-float/);
    assert.match(componente, /lg:grid-cols-3/);
    assert.match(componente, /lg:grid-cols-4/);
    assert.match(componente, /className="lg:col-span-2"/);
    const regaloCss = source('src/components/portada/portada.css');
    assert.match(regaloCss, /translateY\(-4px\)/);
    assert.match(regaloCss, /prefers-reduced-motion: reduce/);
    assert.match(regaloCss, /animation: none/);
    const mural = source('src/components/home/mural.tsx');
    assert.match(mural, /h-\[460px\][\s\S]*sm:h-\[600px\]/);
  });
});

describe('las lecturas', () => {
  test('mezclan todos los formatos firmados por fecha, con tope', () => {
    const guia = post('guia', '2026-10-03');
    const { lecturas, firmadas } = portada({
      reflexiones: [post('reflexion', '2026-10-06'), post('reflexion-vieja', '2026-09-01')],
      guias: [guia],
      otras: [post('sistema-reciente', '2026-10-07'), post('nota-reciente', '2026-10-05')],
    });
    assert.deepEqual(lecturas.map((p) => p.slug), ['sistema-reciente', 'reflexion', 'nota-reciente']);
    assert.equal(lecturas.length, MAX_LECTURAS);
    assert.equal(firmadas.length, 5);
  });
});

describe('el taller', () => {
  test('existe con activos o con sistemas, y enseña una muestra', () => {
    const sistemas = [1, 2, 3].map((n) => post(`sistema-${n}`, `2026-09-0${n}`));
    const activos = [1, 2, 3, 4].map((n) => ({ id: `a${n}` }));
    const taller = portada({ sistemas, activos, destacados: activos.slice(0, 2) }).taller;
    assert.deepEqual(taller?.activos, activos.slice(0, 2));
    assert.equal(taller?.totalActivos, 4);
    assert.equal(taller?.sistemas.length, MAX_SISTEMAS);
    assert.equal(taller?.totalSistemas, 3);
    assert.ok(portada({ sistemas }).taller);
    assert.ok(portada({ activos }).taller);
  });
});

describe('qué le falta para ser la home', () => {
  const reflexiones = [1, 2, 3].map((n) => post(`r${n}`, `2026-10-0${n}`));
  const completa = { reflexiones, activos: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] };

  test('con el mínimo por zona, nada', () => {
    assert.deepEqual(portada(completa).faltan, []);
    assert.deepEqual(MINIMOS, { reflexiones: 3, activos: 3 });
  });

  test('cada condición que deja de cumplirse aparece, y solo esa', () => {
    assert.deepEqual(portada({ ...completa, reflexiones: reflexiones.slice(0, 1) }).faltan, ['Reflexiones: 1 de 3.']);
    assert.deepEqual(portada({ ...completa, activos: [{ id: 'a' }] }).faltan, ['Activos instalables en el catálogo: 1 de 3.']);
  });
});

describe('la home es la portada', () => {
  const pagina = source('src/app/page.tsx');
  const componente = source('src/components/portada/portada.tsx');

  test('mientras no le falte nada: el mínimo de cada zona', () => {
    // La condición de la fase 9. Si falla, lo publicado ya no sostiene esta
    // portada: o vuelve lo que falta, o la home deja de ser esta página.
    assert.deepEqual(leerPortada().faltan, []);
  });

  test('se lee sin errores y no enseña la misma pieza dos veces', () => {
    const real = leerPortada();
    const slugs = real.lecturas.map((p) => p.slug);
    assert.equal(new Set(slugs).size, slugs.length);
    assert.ok(real.firmadas.length >= real.lecturas.length);
  });

  test('la página es la home del blog de NBI, con su canónica y sus datos de autor', () => {
    // 26-nov-2026: la home ya no es la portada de revista (se conserva en la
    // etiqueta design/blog-personal-v1); los componentes siguen y se prueban.
    assert.match(pagina, /<SubscribeForm source="home"/);
    assert.match(pagina, /<JsonLd data=\{\[websiteJsonLd\(\), personJsonLd\(\), organizationJsonLd\(\)\]\} \/>/);
    assert.match(pagina, /canonical: siteConfig\.url/);
    assert.doesNotMatch(componente, /<Hero\b|<h1\b/, 'la promesa la pone el hero, una vez.');
    assert.match(componente, /source="home-regalo"/);
    assert.match(componente, /datosRegaloDeLaSemana\(\)/);
    assert.match(componente, /postDeRecurso\(recurso\.slug, allPosts\)/);
    assert.match(componente, /function Destacado\(/);
    assert.match(componente, /function ArchivoRegalos\(/);
    const hero = source('src/components/home/hero.tsx');
    assert.match(hero, /`Te mando gratis: \$\{regalo\.title\}`/);
    assert.match(hero, /resource: regalo\.slug/);
    assert.match(componente, /imagen=\{esRegaloAlta \? REGALO\.imagen : undefined\}/);
    assert.ok(hero.indexOf('<SubscribeForm') < hero.indexOf('siteConfig.newsletter.regalo'));
    assert.ok(hasOwnSignupForm('/'));
  });

  test('revalida cada hora, así que nada de lo que pinta abre un fichero', () => {
    assert.match(pagina, /export const revalidate = 3600;/);
    // En una revalidación content/posts puede no estar, y una lectura que
    // falla en silencio dejaría la home sin breves ni lecturas.
    for (const fichero of ['src/lib/portada-lectura.ts', 'src/lib/portada-home.ts', 'src/components/portada/portada.tsx']) {
      assert.doesNotMatch(source(fichero), /from "node:(fs|path)"|readFileSync|process\.cwd\(\)/, `${fichero} lee del disco.`);
    }
    const velite = source('velite.config.ts');
    assert.doesNotMatch(velite, /s\.raw\(\)/, 'el texto fuente no debe viajar en la colección.');
  });

  test('el prototipo se fue con la sustitución', () => {
    const urls = sitemap().map((entry) => entry.url);
    assert.ok(!urls.some((url) => url.startsWith(`${siteConfig.url}/portada`)));
    assert.doesNotMatch(componente, /tratamiento|NotaDePrototipo/);
    assert.ok(!hasOwnSignupForm('/portada') && !hasOwnSignupForm('/portada/b'));
  });

  test('la navegación empieza por los artículos y no lleva a un estante vacío', () => {
    assert.equal(navLinks[0].href, '/lecturas');
    const hrefs: string[] = navLinks.map((link) => link.href);
    for (const [estante, ruta] of Object.entries(RUTA_POR_ESTANTE) as [Estante, string][]) {
      if (ruta !== '/lecturas' && hrefs.includes(ruta)) {
        assert.ok(tienePaginaViva(estante), `la navegación enlaza ${ruta}, que hoy responde 404.`);
      }
    }
  });
});
