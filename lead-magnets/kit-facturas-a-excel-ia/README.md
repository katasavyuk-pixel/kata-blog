# Lead magnet — «Kit Facturas a Excel con IA»

Descargable del artículo `pasar-facturas-a-excel-con-ia` (frontmatter `recurso: kit-facturas-a-excel-ia`). Versión 1.1, del 01/12/2026 (la 1.0 era del 30/11/2026: 500 filas y la retención repetida en cada fila contaba varias veces).

| Pieza | Dónde vive | Cómo llega |
|---|---|---|
| **El kit** (`kit-facturas-a-excel-ia.zip`) | Bucket privado `lead-magnets`, ruta `kit-facturas-a-excel-ia/kit-facturas-a-excel-ia.zip`, fila `kit-facturas-a-excel-ia` en `public.resources` | Formulario «Enviármelo» del artículo → doble opt-in → botón de descarga firmado en el primer correo (o `sendResourceDelivery` si el correo ya estaba confirmado). También desde `/herramientas`. |

El zip **no está en el repo**: vive solo en el bucket. Aquí están los generadores, para poder rehacerlo.

## Qué contiene el zip

Carpeta `kit-facturas-a-excel-ia/`:

- `LEEME.txt`: por dónde empezar, aviso de que es una copia de trabajo (no sustituye a la factura original, al programa de contabilidad ni a la gestoría) y que no es asesoramiento fiscal.
- `01-instrucciones-para-la-ia.txt`: bloques para copiar en el asistente (extraer un lote, el siguiente lote y el plan B si todo cae en una columna). Sale de `instrucciones.txt`.
- `02-plantilla-facturas-recibidas.xlsx`: pestañas «Empieza aquí», «Facturas» (5.000 filas con fórmulas, hasta la fila 5001; columnas grises que comprueban si cuadra, el IVA, duplicadas, la letra del NIF y el trimestre) y «Resumen» por trimestre, que suma las columnas hasta la última fila de Excel (sin la fila de títulos). Las columnas ocultas V y W cuentan la retención y los otros importes una sola vez por factura (NIF + n.º): si el mismo importe se repite en varias filas de la misma factura, solo cuenta la primera; importes distintos se suman. Sale de `gen_xlsx.py`.
- `03-skill-claude-facturas-a-excel.zip`: las mismas reglas como skill para Claude (`skill/facturas-a-excel/SKILL.md`). Se sube tal cual, sin descomprimir.

## Cómo se regenera

```bash
cd lead-magnets/kit-facturas-a-excel-ia

# Plantilla vacía (la que va en el kit; no lleva filas de ejemplo)
python3 gen_xlsx.py 02-plantilla-facturas-recibidas.xlsx

# Skill para Claude (carpeta facturas-a-excel/ con SKILL.md dentro)
rm -f 03-skill-claude-facturas-a-excel.zip
( cd skill && zip -X -r ../03-skill-claude-facturas-a-excel.zip facturas-a-excel )

# Zip del kit
rm -rf /tmp/kit-facturas-a-excel-ia
mkdir /tmp/kit-facturas-a-excel-ia
cp LEEME.txt instrucciones.txt /tmp/kit-facturas-a-excel-ia/
mv /tmp/kit-facturas-a-excel-ia/instrucciones.txt /tmp/kit-facturas-a-excel-ia/01-instrucciones-para-la-ia.txt
cp 02-plantilla-facturas-recibidas.xlsx 03-skill-claude-facturas-a-excel.zip /tmp/kit-facturas-a-excel-ia/
rm -f /tmp/kit-facturas-a-excel-ia.zip
( cd /tmp && zip -X -r kit-facturas-a-excel-ia.zip kit-facturas-a-excel-ia )
```

No subas al repo el zip ni la plantilla `.xlsx` generada.

## Prueba de la plantilla

```bash
python3 test_plantilla.py   # necesita openpyxl y LibreOffice (soffice)
```

Pega facturas de prueba (una con dos tipos de IVA y la retención repetida, otra con dos retenciones distintas y otra en la fila 600), recalcula con LibreOffice headless y comprueba «Cuadra», «Estado» y el «Resumen».

## Publicar (o republicar) el kit

El orden importa: primero el archivo, luego la fila, luego el artículo. Si la fila está publicada y el archivo no existe, la descarga falla justo después de confirmar el correo. Y el artículo con `recurso:` promete una descarga: no se publica si el archivo o la fila no están.

1. Sube `kit-facturas-a-excel-ia.zip` al bucket `lead-magnets`, carpeta `kit-facturas-a-excel-ia/`.
2. Ejecuta su bloque de `supabase/seeds/resources.sql` en el editor SQL del proyecto.
3. Comprueba que `/herramientas` lo lista, y mándate la secuencia de prueba
   (`POST /api/welcome-sequence/test`) con `resource: kit-facturas-a-excel-ia`. Descarga el zip desde el botón
   del correo y ábrelo.
