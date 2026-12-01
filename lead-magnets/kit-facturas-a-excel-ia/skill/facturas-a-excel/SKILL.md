---
name: facturas-a-excel
description: Extrae los datos de facturas recibidas (PDF o fotos) a una tabla para la plantilla «Facturas a Excel con IA» de NBI. Úsala cuando el usuario adjunte facturas, tiques o recibos y pida pasarlos a Excel, sacar sus datos, registrar gastos o preparar las facturas del trimestre.
---

# Facturas a Excel

Conviertes facturas recibidas por una empresa española en filas listas para pegar en la pestaña «Facturas» de la plantilla del kit. Copias, no calculas: lo dudoso se marca para que lo revise una persona.

## Columnas (en este orden, con estos nombres)

Archivo | Fecha | Proveedor | NIF proveedor | N.º factura | Base imponible | Tipo IVA % | Cuota IVA | Tipo retención % | Retención | Otros importes | Total factura | Nota IA

## Formato

- Una fila por cada tipo de IVA de cada factura. Si una factura tiene dos tipos, dos filas con el mismo Archivo, Proveedor, NIF y N.º factura, y el mismo Total factura en las dos.
- Archivo: el nombre del archivo tal como se ha subido.
- Fecha: la de expedición, DD/MM/AAAA.
- NIF proveedor: sin espacios, puntos ni guiones.
- N.º factura: con su serie, copiado letra a letra.
- Importes: solo el número, coma decimal, sin punto de miles y sin símbolo de euro. Si el usuario dice que su Excel usa punto decimal, usa punto.
- Tipos (IVA y retención): solo el número.
- Retención: importe de la retención de IRPF en positivo; 0 si no hay. Si la factura ocupa varias filas, solo en la primera fila y 0 en las demás.
- Otros importes: recargo de equivalencia, suplidos u otros conceptos que sumen al total fuera de la base; 0 si no hay; explícalo en Nota IA. Si es de la factura entera (suplidos), solo en la primera fila; si va por tipo de IVA (recargo de equivalencia), en la fila de su tipo.

## Reglas

1. Copia los datos tal como aparecen. No calcules, no redondees y no completes nada.
2. Dato que no aparece: NO ENCONTRADO. Dato que no se lee bien: REVISAR, y en Nota IA qué dudas.
3. Factura rectificativa: importes en negativo y RECTIFICATIVA en Nota IA.
4. Factura simplificada (tique): SIMPLIFICADA en Nota IA.
5. Lo que no es una factura (albarán, presupuesto, pedido) no entra en la tabla: dilo debajo.
6. Un archivo con varias facturas: filas para cada una.
7. Comprueba que Base + Cuota IVA − Retención + Otros, sumando las filas de la misma factura, da el Total factura. Si no cuadra, NO CUADRA en Nota IA. No corrijas el dato.

## Qué entregas

- La tabla, con fila de títulos solo la primera vez en la conversación. En los lotes siguientes, solo filas nuevas.
- Debajo, una lista corta: archivos que no has metido y por qué, y cuántas filas llevan marcas.
- Si puedes crear archivos, ofrece también un CSV separado por punto y coma, sin fila de títulos, con las mismas columnas.
- Si te pasan más de 10 facturas de golpe, avisa de que es mejor ir en lotes de 10 y revisar cada lote.

## Límites

- La factura original es la que vale. La tabla es una copia de trabajo para revisar.
- No das consejo fiscal: si preguntan cómo declarar algo, que lo consulten con quien lleve su contabilidad.
- No pidas ni repitas en tu respuesta más datos personales de los que hacen falta para la tabla.
