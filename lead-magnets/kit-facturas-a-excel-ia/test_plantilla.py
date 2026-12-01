"""Prueba de la plantilla del kit «Facturas a Excel con IA» (NBI).

Genera la plantilla con gen_xlsx.py, pega unas facturas de prueba, la recalcula con
LibreOffice headless y comprueba los resultados:

1. Una factura con dos tipos de IVA y la misma retención repetida en sus dos filas:
   la retención cuenta una sola vez (Cuadra = OK y el Resumen la suma una vez).
2. Una factura con dos retenciones distintas en dos filas: se suman las dos.
3. Una factura pegada en la fila 600: tiene comprobaciones y entra en el Resumen.

Uso: python3 test_plantilla.py [ruta/a/gen_xlsx.py]   (necesita openpyxl y soffice)
"""
import os, subprocess, sys, tempfile
from datetime import date
from openpyxl import load_workbook

here = os.path.dirname(os.path.abspath(__file__))
gen = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, 'gen_xlsx.py')
tmp = tempfile.mkdtemp(prefix='kit-facturas-')
src = os.path.join(tmp, 'plantilla.xlsx')
subprocess.run([sys.executable, gen, src], check=True, stdout=subprocess.DEVNULL)

wb = load_workbook(src)
fs = wb['Facturas']
filas = {
    # Factura A: 21 % y 10 %, retención 30 repetida en las dos filas. 100+21+100+10-30 = 201
    2: ('a.pdf', date(2026, 10, 3), 'Asesor Prueba', '12345678Z', 'A-1', 100, 21, 21, 15, 30, 0, 201, ''),
    3: ('a.pdf', date(2026, 10, 3), 'Asesor Prueba', '12345678Z', 'A-1', 100, 10, 10, 15, 30, 0, 201, ''),
    # Factura B: dos retenciones distintas (10 y 5). 200+42+100+10-15 = 337
    4: ('b.pdf', date(2026, 11, 4), 'Asesor Prueba', '12345678Z', 'B-2', 200, 21, 42, 5, 10, 0, 337, ''),
    5: ('b.pdf', date(2026, 11, 4), 'Asesor Prueba', '12345678Z', 'B-2', 100, 10, 10, 5, 5, 0, 337, ''),
    # Factura C en la fila 600
    600: ('c.pdf', date(2026, 12, 1), 'Tienda Prueba SL', 'B11111111', 'C-600', 1000, 21, 210, 0, 0, 0, 1210, ''),
}
for r, row in filas.items():
    for j, v in enumerate(row, 1):
        fs.cell(r, j, v)
wb.save(src)

out = os.path.join(tmp, 'out')
subprocess.run(['soffice', '--headless', '--calc', '--convert-to', 'xlsx', '--outdir', out, src],
               check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wb = load_workbook(os.path.join(out, 'plantilla.xlsx'), data_only=True)
fs, rs = wb['Facturas'], wb['Resumen']

fallos = []
def igual(nombre, real, esperado):
    ok = (abs(real - esperado) < 0.005) if isinstance(esperado, (int, float)) and isinstance(real, (int, float)) else real == esperado
    print(f"{'OK ' if ok else 'MAL'} {nombre}: {real!r} (esperado {esperado!r})")
    if not ok:
        fallos.append(nombre)

for r in (2, 3, 4, 5, 600):
    igual(f'Facturas!O{r} Cuadra', fs[f'O{r}'].value, 'OK')
    igual(f'Facturas!T{r} Estado', fs[f'T{r}'].value, 'LISTA')
t4 = {rs.cell(i, 1).value: i for i in range(5, 9)}['T4']
igual('Resumen T4 filas', rs.cell(t4, 2).value, 5)
igual('Resumen T4 base', rs.cell(t4, 3).value, 100 + 100 + 200 + 100 + 1000)
igual('Resumen T4 cuota IVA', rs.cell(t4, 4).value, 21 + 10 + 42 + 10 + 210)
igual('Resumen T4 retención', rs.cell(t4, 5).value, 30 + 15)
igual('Resumen T4 filas por mirar', rs.cell(t4, 7).value, 0)
for i in range(11, 17):  # alertas: no cuadra, IVA, duplicadas, NIF, fechas, por mirar
    igual(f'Resumen alerta «{rs.cell(i, 1).value}»', rs.cell(i, 2).value, 0)
print('RESULTADO:', 'FALLA ' + ', '.join(fallos) if fallos else 'todo OK')
sys.exit(1 if fallos else 0)
