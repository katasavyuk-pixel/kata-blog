import sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.formatting.rule import FormulaRule
from openpyxl.worksheet.datavalidation import DataValidation
out=sys.argv[1]; demo=len(sys.argv)>2
N=500
NAVY='03203D'; TEAL='07738D'
wb=Workbook()
# --- Empieza aquí
ws=wb.active; ws.title='Empieza aquí'
ws.column_dimensions['A'].width=4; ws.column_dimensions['B'].width=110
rows=[('Kit «Facturas a Excel con IA» · plantilla de facturas recibidas',Font(bold=True,size=16,color=NAVY)),
('NBI (Nexora Business Intelligence) · ianexora.com/blog · v1.0, diciembre de 2026',Font(size=10,color='5D6979')),
('',None),
('Cómo se usa',Font(bold=True,size=12,color=TEAL)),
('1. Pasa un lote de facturas (10 como mucho) por la IA con el BLOQUE 1 de 01-instrucciones-para-la-ia.txt.',None),
('2. Copia la tabla que te devuelve y pégala en la pestaña «Facturas», en la primera fila vacía de la columna A (sin la fila de títulos).',None),
('3. Las columnas grises (N a T) se calculan solas. No escribas en ellas.',None),
('4. Filtra la columna T por «MIRAR» y abre esas facturas junto a la fila: corrige el dato a mano en la columna amarilla.',None),
('5. Cuando todo esté en «LISTA», la pestaña «Resumen» te da los totales por trimestre para pasárselos a quien lleve tu contabilidad.',None),
('',None),
('Qué comprueba cada columna gris',Font(bold=True,size=12,color=TEAL)),
('O · Cuadra: base + IVA − retención + otros de todas las filas de la factura = total factura (margen de 2 céntimos).',None),
('P · IVA: base × tipo de IVA = cuota (margen de 2 céntimos). Detecta un tipo o una cuota mal leídos.',None),
('Q · Duplicada: mismo NIF, mismo número de factura y mismo tipo de IVA en dos filas. Pasa cuando subes la misma factura dos veces.',None),
('R · NIF: en un DNI o NIE comprueba la letra de control; en una empresa, solo el formato (letra inicial y 9 caracteres). Un NIF extranjero sale como REVISAR: míralo tú.',None),
('S · Trimestre: año y trimestre de la fecha de la factura. Si sale REVISAR FECHA, la fecha no se ha pegado como fecha.',None),
('T · Estado: LISTA si todo lo anterior está bien y la IA no ha dejado ninguna marca; MIRAR si hay algo que revisar.',None),
('',None),
('Si los importes se pegan como texto',Font(bold=True,size=12,color=TEAL)),
('Las instrucciones piden coma decimal (Excel en español). Si tu Excel usa punto decimal, cambia esa regla en el BLOQUE 1 antes de empezar.',None),
('',None),
('Límites',Font(bold=True,size=12,color=TEAL)),
('Es una copia de trabajo de tus facturas recibidas. La factura original es la que vale, y esta hoja no sustituye a tu programa de contabilidad ni a tu gestoría.',None),
('Uso libre: adáptala en tu empresa como quieras.',None)]
for i,(t,f) in enumerate(rows,1):
    c=ws.cell(i+1,2,t); c.alignment=Alignment(wrap_text=True,vertical='top')
    if f: c.font=f
# --- Facturas
fs=wb.create_sheet('Facturas')
hdr=['Archivo','Fecha','Proveedor','NIF proveedor','N.º factura','Base imponible','Tipo IVA %','Cuota IVA','Tipo retención %','Retención','Otros importes','Total factura','Nota IA',
     'Neto fila','Cuadra','IVA','Duplicada','NIF','Trimestre','Estado','NIF limpio']
widths=[22,11,26,13,15,13,9,11,10,11,10,13,28,11,11,12,11,12,10,9,12]
thin=Side(style='thin',color='DBE7F1')
for j,(h,w) in enumerate(zip(hdr,widths),1):
    c=fs.cell(1,j,h); c.font=Font(bold=True,color='FFFFFF'); c.alignment=Alignment(wrap_text=True,vertical='center')
    c.fill=PatternFill('solid',fgColor=NAVY if j<=13 else TEAL)
    fs.column_dimensions[c.column_letter].width=w
fs.row_dimensions[1].height=32
fs.freeze_panes='A2'
L='"TRWAGMYFPDXBNJZSQVHLCKE"'
for r in range(2,N+2):
    f={}
    f['N']=f'=IF($E{r}="","",IFERROR($F{r}+N($H{r})-N($J{r})+N($K{r}),"REVISAR"))'
    f['O']=f'=IF($E{r}="","",IFERROR(IF(ABS(SUMIFS($N$2:$N${N+1},$D$2:$D${N+1},$D{r},$E$2:$E${N+1},$E{r})-$L{r})<=0.02,"OK","NO CUADRA"),"REVISAR"))'
    f['P']=f'=IF($E{r}="","",IFERROR(IF(ABS($F{r}*$G{r}/100-$H{r})<=0.02,"OK","REVISAR IVA"),"REVISAR"))'
    f['Q']=f'=IF($E{r}="","",IF(COUNTIFS($D$2:$D${N+1},$D{r},$E$2:$E${N+1},$E{r},$G$2:$G${N+1},$G{r})>1,"DUPLICADA","NO"))'
    f['U']=f'=UPPER(SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(TRIM($D{r}),"-","")," ",""),".",""))'
    x=f'$U{r}'
    dni=f'IF(MID({L},MOD(VALUE(LEFT({x},8)),23)+1,1)=RIGHT({x},1),"OK","LETRA MAL")'
    nie=f'IF(MID({L},MOD(VALUE((FIND(LEFT({x},1),"XYZ")-1)&MID({x},2,7)),23)+1,1)=RIGHT({x},1),"OK","LETRA MAL")'
    f['R']=(f'=IF($E{r}="","",IFERROR(IF(LEN({x})<>9,"REVISAR",'
            f'IF(ISNUMBER(VALUE(LEFT({x},8))),{dni},'
            f'IF(ISNUMBER(FIND(LEFT({x},1),"XYZ")),{nie},'
            f'IF(ISNUMBER(FIND(LEFT({x},1),"ABCDEFGHJNPQRSUVW")),"FORMATO OK","REVISAR")))),"REVISAR"))')
    f['S']=f'=IF($E{r}="","",IFERROR(YEAR($B{r})&"-T"&ROUNDUP(MONTH($B{r})/3,0),"REVISAR FECHA"))'
    f['T']=(f'=IF($E{r}="","",IF(AND($O{r}="OK",$P{r}="OK",$Q{r}="NO",OR($R{r}="OK",$R{r}="FORMATO OK"),LEFT($S{r},1)<>"R",'
            f'COUNTIF($A{r}:$M{r},"*NO ENCONTRADO*")=0,COUNTIF($A{r}:$M{r},"*REVISAR*")=0,COUNTIF($M{r},"*NO CUADRA*")=0),"LISTA","MIRAR"))')
    for col,v in f.items():
        c=fs[f'{col}{r}']; c.value=v; c.fill=PatternFill('solid',fgColor='EEF1F4'); c.font=Font(color='3D4A5C' if col!='T' else NAVY,bold=(col=='T'))
    fs[f'B{r}'].number_format='DD/MM/YYYY'
    for col in 'FHJKLN': fs[f'{col}{r}'].number_format='#,##0.00'
    for col in 'ABCDEFGHIJKLM': fs[f'{col}{r}'].fill=PatternFill('solid',fgColor='FFFBEA')
fs.column_dimensions['U'].hidden=True
rng=f'N2:T{N+1}'
red=PatternFill('solid',fgColor='FDE2E2'); green=PatternFill('solid',fgColor='DFF5E8')
fs.conditional_formatting.add(rng,FormulaRule(formula=['OR(N2="NO CUADRA",N2="REVISAR",N2="REVISAR IVA",N2="DUPLICADA",N2="LETRA MAL",N2="REVISAR FECHA",N2="MIRAR")'],fill=red,font=Font(color='B91C1C',bold=True)))
fs.conditional_formatting.add(f'T2:T{N+1}',FormulaRule(formula=['T2="LISTA"'],fill=green,font=Font(color='0F6B3A',bold=True)))
fs.conditional_formatting.add(f'A2:M{N+1}',FormulaRule(formula=['OR(ISNUMBER(SEARCH("NO ENCONTRADO",A2)),ISNUMBER(SEARCH("REVISAR",A2)),ISNUMBER(SEARCH("NO CUADRA",A2)))'],fill=red,font=Font(color='B91C1C',bold=True)))
fs.auto_filter.ref=f'A1:T{N+1}'
if demo:
    from datetime import date
    data=[('f1.pdf',date(2026,10,3),'Papelería Ejemplo SL','B00000000','A-0101',100,21,21,0,0,0,121,''),
          ('f2.pdf',date(2026,10,9),'Asesor Ejemplo','12345678Z','2026/045',500,21,105,15,75,0,530,''),
          ('f3.pdf',date(2026,11,2),'Bar Ejemplo SL','B00000000','T-77',50,10,5,0,0,0,57,'NO CUADRA'),
          ('f4.pdf',date(2026,11,5),'Fruta Ejemplo SL','B11111111','F26-9',100,21,21,0,0,0,231,''),
          ('f4.pdf',date(2026,11,5),'Fruta Ejemplo SL','B11111111','F26-9',100,10,10,0,0,0,231,''),
          ('f5.pdf',date(2026,12,1),'Otro Ejemplo','12345678A','9',10,21,2.1,0,0,0,12.1,''),
          ('f1-bis.pdf',date(2026,10,3),'Papelería Ejemplo SL','B00000000','A-0101',100,21,21,0,0,0,121,''),
          ('f6.pdf',date(2026,12,2),'Tienda Ejemplo','X1234567L','77',10,21,'REVISAR',0,0,0,12.1,'REVISAR cuota borrosa')]
    for i,row in enumerate(data,2):
        for j,v in enumerate(row,1): fs.cell(i,j,v)
# --- Resumen
rs=wb.create_sheet('Resumen')
rs['A1']='Resumen por trimestre'; rs['A1'].font=Font(bold=True,size=14,color=NAVY)
rs['A2']='Año'; rs['B2']=2026; rs['B2'].fill=PatternFill('solid',fgColor='FFFBEA'); rs['C2']='← cambia el año aquí'
h2=['Trimestre','Filas','Base imponible','Cuota IVA','Retención','Otros importes','Filas por mirar']
for j,h in enumerate(h2,1):
    c=rs.cell(4,j,h); c.font=Font(bold=True,color='FFFFFF'); c.fill=PatternFill('solid',fgColor=NAVY)
    rs.column_dimensions[c.column_letter].width=16
R=f'$2:${N+1}'
for i,t in enumerate(['T1','T2','T3','T4'],5):
    k=f'$B$2&"-{t}"'
    rs.cell(i,1,t)
    rs.cell(i,2,f'=COUNTIF(Facturas!$S$2:$S${N+1},{k})')
    for j,col in zip(range(3,7),'FHJK'):
        c=rs.cell(i,j,f'=SUMIFS(Facturas!${col}$2:${col}${N+1},Facturas!$S$2:$S${N+1},{k})'); c.number_format='#,##0.00'
    rs.cell(i,7,f'=COUNTIFS(Facturas!$S$2:$S${N+1},{k},Facturas!$T$2:$T${N+1},"MIRAR")')
rs['A10']='Alertas en toda la hoja'; rs['A10'].font=Font(bold=True,color=TEAL)
al=[('No cuadra','O','NO CUADRA'),('IVA por revisar','P','REVISAR IVA'),('Duplicadas','Q','DUPLICADA'),('NIF con letra mal','R','LETRA MAL'),('Fechas por revisar','S','REVISAR FECHA'),('Filas por mirar (total)','T','MIRAR')]
for i,(t,col,v) in enumerate(al,11):
    rs.cell(i,1,t); rs.cell(i,2,f'=COUNTIF(Facturas!${col}$2:${col}${N+1},"{v}")')
rs['A18']='Los importes salen de lo que has pegado. Antes de pasárselos a nadie, que «Filas por mirar» esté a 0.'
rs['A18'].font=Font(italic=True,color='5D6979')
wb.save(out); print('ok',out)
