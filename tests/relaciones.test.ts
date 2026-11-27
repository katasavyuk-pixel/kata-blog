import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { LIBRARY_ITEMS } from '@/config/library';
import { allPosts } from '@/lib/posts';
import { apareceEn, buildGrafo, grafo, relacionesDe } from '@/lib/relaciones';

/**
 * Las relaciones entre piezas: se declaran en un sitio y se demuestran.
 *
 * Una reflexión dice «a raíz de» qué pieza nació y «se resuelve con» qué
 * sistema. El enlace inverso —qué se escribió a raíz de una pieza, dónde
 * aparece un sistema— se deriva, así que no puede faltar ni contradecirse.
 * `buildGrafo` es la regla; aquí se prueba con una mutación por cada cosa que
 * puede romperse y con lo publicado.
 */
const root = fileURLToPath(new URL('..', import.meta.url));

type Nodo = Parameters<typeof buildGrafo>[0][number];
const nodo = (slug: string, over: Partial<Nodo> = {}): Nodo => ({
  slug,
  formato: 'reflexion',
  a_raiz_de: [],
  se_resuelve_con: [],
  ...over,
});
const ITEMS = [{ id: 'calculadora' }, { id: 'verificador' }];

describe('grafo de relaciones', () => {
  const noticia = nodo('guia-de-partida', { formato: 'guia' });
  const ensayo = nodo('ensayo', { a_raiz_de: ['guia-de-partida'], se_resuelve_con: ['calculadora'] });
  const otro = nodo('otro-ensayo', { a_raiz_de: ['guia-de-partida'] });

  test('las dos direcciones salen de una sola declaración', () => {
    const g = buildGrafo([ensayo, otro, noticia], ITEMS);
    assert.deepEqual(g.aRaizDe.get('ensayo'), [noticia]);
    assert.deepEqual(g.seResuelveCon.get('ensayo'), [ITEMS[0]]);
    // La inversa conserva el orden de las piezas: aquí, el de publicación.
    assert.deepEqual(g.dioLugarA.get('guia-de-partida'), [ensayo, otro]);
    assert.deepEqual(g.apareceEn.get('calculadora'), [ensayo]);
    assert.equal(g.apareceEn.has('verificador'), false);
  });

  const ROTAS: [string, Nodo[], RegExp][] = [
    ['un slug que no existe o no está publicado', [nodo('a', { a_raiz_de: ['no-existe'] })], /a_raiz_de apunta a «no-existe»/],
    ['un sistema que no está en el catálogo', [nodo('a', { se_resuelve_con: ['inventado'] })], /se_resuelve_con apunta a «inventado»/],
    ['una pieza que se cita a sí misma', [nodo('a', { a_raiz_de: ['a'] })], /se cita a sí mismo/],
    ['la misma referencia dos veces', [nodo('a', { a_raiz_de: ['b', 'b'] }), nodo('b')], /repite una referencia/],
  ];
  for (const [nombre, posts, mensaje] of ROTAS) {
    test(`${nombre} rompe la build`, () => {
      assert.throws(() => buildGrafo(posts, ITEMS), mensaje);
    });
  }

  test('todos los fallos se informan juntos', () => {
    assert.throws(
      () => buildGrafo([nodo('a', { a_raiz_de: ['x'], se_resuelve_con: ['y'] })], ITEMS),
      (error: Error) => /«x»/.test(error.message) && /«y»/.test(error.message),
    );
  });
});

describe('lo publicado', () => {
  test('el grafo se construye con los posts y el catálogo reales', () => {
    assert.doesNotThrow(() => buildGrafo(allPosts, LIBRARY_ITEMS));
  });

  test('cada relación declarada tiene su inversa', () => {
    for (const post of allPosts) {
      const { aRaizDe, seResuelveCon } = relacionesDe(post);
      assert.equal(aRaizDe.length, post.a_raiz_de.length, post.slug);
      assert.equal(seResuelveCon.length, post.se_resuelve_con.length, post.slug);
      for (const citado of aRaizDe) {
        assert.ok(relacionesDe(citado).dioLugarA.includes(post), `${citado.slug} no enlaza de vuelta a ${post.slug}`);
      }
      for (const item of seResuelveCon) {
        assert.ok(apareceEn(item.id).includes(post), `${item.id} no enlaza de vuelta a ${post.slug}`);
      }
    }
    assert.ok(grafo.seResuelveCon.size > 0, 'no hay ninguna relación publicada: este test no prueba nada');
  });
});

describe('la página pinta lo que el grafo dice', () => {
  test('los tres bloques salen de relacionesDe y no pintan nada sin relaciones', () => {
    const pagina = readFileSync(join(root, 'src/app/[slug]/page.tsx'), 'utf8');
    assert.match(pagina, /const relaciones = relacionesDe\(post\);/);
    assert.match(pagina, /<ARaizDe posts=\{relaciones\.aRaizDe\} \/>/);
    assert.match(pagina, /<SeResuelveCon items=\{relaciones\.seResuelveCon\} \/>/);
    assert.match(pagina, /<DioLugarA posts=\{relaciones\.dioLugarA\} \/>/);
    const bloques = readFileSync(join(root, 'src/components/blog/relaciones.tsx'), 'utf8');
    assert.equal((bloques.match(/\.length === 0\) return null;/g) ?? []).length, 3);
  });
});
