// Informe de la noche en PDF, parte por parte (como el Excel, pero corregido).
// Se arma en el equipo con jsPDF: no sube nada a ningún lado.
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { bs } from '../formato.js'
import { MESES } from '../fechas.js'
import { AREAS, CUENTAS } from '../mesas/catalogo.js'
import { CAMPOS } from '../caja/calculo.js'
import { caminoTrazo, ANCHO, ALTO } from '../personal/firma.js'

const NOCHE = [7, 16, 28]
const OCEANO = [3, 105, 161]
const CIELO = [224, 242, 254]
const GRIS = [107, 122, 144]
const PARTES = { ventas: 'Ventas', mesas: 'Mesas', personal: 'Personal', extras: 'Extras', producto: 'Producto' }

const monto = (n) => bs(Math.round((Number(n) || 0) * 100) / 100)
const der = (t) => ({ content: t, styles: { halign: 'right' } })
const menos = (n) => (n ? '- ' + monto(n) : monto(0))

/** Firma (trazos del Apple Pencil) como imagen PNG para el PDF. */
function firmaPng(firma) {
  if (!firma?.trazos?.length || typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = ANCHO; c.height = ALTO
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#111827'
  for (const t of firma.trazos) ctx.fill(new Path2D(caminoTrazo(t, 2.2)))
  return c.toDataURL('image/png')
}

/** Arma el PDF. Devuelve el documento de jsPDF. */
export function armarPdf(fecha, r) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const M = 14
  const titulo = `Sábado ${fecha.getDate()} de ${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`
  let y = 0

  // Encabezado
  doc.setFillColor(...NOCHE).rect(0, 0, W, 34, 'F')
  doc.setTextColor(255).setFont('helvetica', 'bold').setFontSize(9)
  doc.text('PACHA SUNSET  ·  CIERRE DE LA NOCHE', M, 12)
  doc.setFontSize(20).text(titulo, M, 24)
  doc.setFontSize(9).setFont('helvetica', 'normal').text('Sopglide Nox', W - M, 12, { align: 'right' })

  // Ganancia
  y = 44
  doc.setFillColor(...CIELO).roundedRect(M, y, W - 2 * M, 30, 4, 4, 'F')
  doc.setTextColor(...OCEANO).setFont('helvetica', 'bold').setFontSize(9).text('GANANCIA DE PACHA', M + 6, y + 9)
  doc.setTextColor(...NOCHE).setFontSize(26).text(monto(r.ganancia), M + 6, y + 23)
  doc.setFontSize(9).setTextColor(...GRIS).setFont('helvetica', 'normal')
  doc.text(`50% MAMA aparte: ${monto(r.mama)}`, W - M - 6, y + 23, { align: 'right' })
  y += 38

  if (r.faltan.length) {
    doc.setTextColor(180, 83, 9).setFontSize(9).setFont('helvetica', 'bold')
    doc.text(`Sin enviar: ${[...new Set(r.faltan.map((k) => PARTES[k]))].join(', ')}`, M, y)
    y += 6
  }

  const base = {
    margin: { left: M, right: M, top: 18, bottom: 16 },
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 9.5, cellPadding: { top: 2.2, bottom: 2.2, left: 2.5, right: 2.5 }, textColor: NOCHE, lineColor: [226, 232, 240], lineWidth: { bottom: 0.2 } },
    headStyles: { fontStyle: 'bold', textColor: OCEANO, fontSize: 8, fillColor: false },
  }
  const fuerte = { fontStyle: 'bold' }
  const total = (txt, valor, extra = {}) => [{ content: txt, styles: { ...fuerte, fillColor: CIELO, ...extra } }, { content: valor, styles: { ...fuerte, fillColor: CIELO, halign: 'right', ...extra } }]
  const seccion = (txt) => {
    let sy = doc.lastAutoTable ? doc.lastAutoTable.finalY + 10 : y
    if (sy > 260) { doc.addPage(); sy = 20 }
    doc.setTextColor(...OCEANO).setFont('helvetica', 'bold').setFontSize(11).text(txt.toUpperCase(), M, sy)
    return sy + 3
  }

  // 1. Resumen (la hoja RESUMEN del Excel, corregida)
  autoTable(doc, {
    ...base,
    startY: y,
    head: [['RESUMEN', der('MONTO')]],
    columnStyles: { 1: { halign: 'right' } },
    body: [
      ['Ventas del día del evento', monto(r.ventas)],
      ['Preventa de mesas', monto(r.preventa)],
      total('Ingresos', monto(r.ingresos)),
      ['Producto usado', menos(r.producto)],
      ['Pagos al personal', menos(r.personal)],
      ['Gastos extra', menos(r.extras)],
      total('Egresos', menos(r.egresos)),
      total('Resultado del día', monto(r.resultado)),
      ['50% Pachamama para MAMA', menos(r.mama)],
      total('Ganancia de Pacha', monto(r.ganancia), { fillColor: NOCHE, textColor: 255 }),
    ],
  })

  // 2. Ventas
  const c = r.detalle.caja
  const caja = r.detalle.cajaMontos ?? {}
  autoTable(doc, {
    ...base,
    startY: seccion('Ventas · caja de la noche'),
    head: [['DETALLE', der('MONTO')]],
    columnStyles: { 1: { halign: 'right' } },
    body: [
      ...CAMPOS.map((k) => [k.nombre, monto(caja[k.id])]),
      total('Total ventas', monto(c.total)),
      ['Efectivo a entregar (efectivo + cover + guardarropía)', monto(c.efectivo)],
      ['Tarjetas (al banco)', monto(c.tarjeta)],
      ['QR (a la cuenta)', monto(c.qr)],
    ],
  })

  // 3. Mesas
  const ms = r.detalle.mesas
  const nombreArea = (id) => AREAS.find((a) => a.id === id)?.nombre ?? id
  autoTable(doc, {
    ...base,
    startY: seccion('Mesas · preventa'),
    head: [['MESA', 'TITULAR', 'COMBO', 'CUENTA', der('MONTO')]],
    columnStyles: { 0: { cellWidth: 26 }, 2: { cellWidth: 34 }, 3: { cellWidth: 28 }, 4: { halign: 'right', cellWidth: 26 } },
    body: ms.filas.length
      ? ms.filas.map((f) => [`${nombreArea(f.area)} ${f.numero ?? ''}`, f.cliente + (f.nota ? `  (${f.nota})` : ''), f.combo, f.cuenta, monto(f.monto)])
      : [[{ content: 'Sin mesas', colSpan: 5, styles: { textColor: GRIS } }]],
  })
  autoTable(doc, {
    ...base,
    startY: doc.lastAutoTable.finalY + 4,
    head: [['POR ÁREA', der('MONTO')]],
    tableWidth: (W - 2 * M) / 2 - 3,
    columnStyles: { 1: { halign: 'right' } },
    body: [...AREAS.filter((a) => ms.porArea[a.id]).map((a) => [a.nombre, monto(ms.porArea[a.id])]), total('Total mesas', monto(ms.cobrado))],
  })
  const finArea = doc.lastAutoTable.finalY
  const yArea = doc.lastAutoTable.settings.startY
  autoTable(doc, {
    ...base,
    startY: yArea,
    margin: { ...base.margin, left: W / 2 + 3 },
    head: [['POR CUENTA', der('MONTO')]],
    columnStyles: { 1: { halign: 'right' } },
    body: [
      ...CUENTAS.filter((k) => ms.porCuenta[k.id]).map((k) => [k.nombre, monto(ms.porCuenta[k.id])]),
      ['Pachamama cobrado', monto(ms.pachamama)],
      ['Depositar a MAMA (entró a Pacha)', monto(ms.aMama)],
      ['Depositar a Pacha (entró a otra)', monto(ms.aSunset)],
      total('Saldo Pacha Sunset', monto(ms.saldoSunset)),
      ...(ms.porCobrar ? [['Por cobrar (paga después)', monto(ms.porCobrar)]] : []),
      ...(ms.comision ? [['Comisión', monto(ms.comision)]] : []),
    ],
  })
  doc.lastAutoTable.finalY = Math.max(finArea, doc.lastAutoTable.finalY)

  // 4 y 5. Personal y Extras, con la firma de cada uno
  const conFirma = (txt, filas, totalTxt, totalMonto) => {
    const imgs = filas.map((f) => firmaPng(f.firma))
    autoTable(doc, {
      ...base,
      startY: seccion(txt),
      head: [['#', txt === 'Personal' ? 'NOMBRE' : 'GASTO', der('MONTO'), 'FIRMA']],
      columnStyles: { 0: { cellWidth: 11, textColor: GRIS }, 2: { halign: 'right', cellWidth: 28 }, 3: { cellWidth: 46 } },
      didParseCell: (d) => { if (d.section === 'body' && imgs[d.row.index]) d.cell.styles.minCellHeight = 16 },
      body: filas.length
        ? [...filas.map((f, i) => [i + 1, f.nombre, monto(f.monto), imgs[i] ? '' : 'Sin firma']), [{ content: totalTxt, colSpan: 2, styles: { ...fuerte, fillColor: CIELO } }, { content: monto(totalMonto), styles: { ...fuerte, fillColor: CIELO, halign: 'right' } }, { content: '', styles: { fillColor: CIELO } }]]
        : [[{ content: 'Nada', colSpan: 4, styles: { textColor: GRIS } }]],
      didDrawCell: (d) => {
        if (d.section !== 'body' || d.column.index !== 3) return
        const img = imgs[d.row.index]
        if (!img) return
        const h = d.cell.height - 2
        const w = Math.min(d.cell.width - 4, (h * ANCHO) / ALTO)
        doc.addImage(img, 'PNG', d.cell.x + 2, d.cell.y + 1, w, h)
      },
    })
  }
  conFirma('Personal', r.detalle.pagos.personal, 'Total personal', r.personal)
  conFirma('Extras', r.detalle.pagos.extras, 'Total extras', r.extras)

  // 6. Producto
  const pr = r.detalle.producto
  autoTable(doc, {
    ...base,
    startY: seccion('Producto usado'),
    head: [['PRODUCTO', der('USADO'), der('PRECIO'), der('COSTO')]],
    columnStyles: { 1: { halign: 'right', cellWidth: 20 }, 2: { halign: 'right', cellWidth: 28 }, 3: { halign: 'right', cellWidth: 30 } },
    body: pr
      ? [
          ...pr.filas.filter((f) => f.cantidad > 0).map((f) => [f.nombre, f.cantidad, f.precio == null ? 'Sin precio' : monto(f.precio), monto(f.subtotal)]),
          ...(r.detalle.productoExtras ?? []).filter((e) => Number(e.monto) > 0).map((e) => [e.nombre, '', '', monto(e.monto)]),
          [{ content: 'Total producto', colSpan: 3, styles: { ...fuerte, fillColor: CIELO } }, { content: monto(pr.total), styles: { ...fuerte, fillColor: CIELO, halign: 'right' } }],
        ]
      : [[{ content: 'Sin PDF de producto', colSpan: 4, styles: { textColor: GRIS } }]],
  })

  // Pie de cada página
  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...GRIS)
    doc.text(`Pacha Sunset · ${titulo}`, M, 290)
    doc.text(`${i} / ${n}`, W - M, 290, { align: 'right' })
  }
  return doc
}

/** Nombre del archivo: "Pacha 12 de diciembre 2026.pdf". */
export const nombrePdf = (fecha) => `Pacha ${fecha.getDate()} de ${MESES[fecha.getMonth()]} ${fecha.getFullYear()}.pdf`

/**
 * Descarga el PDF. En iPad abre "Compartir" (Guardar en Archivos, WhatsApp…);
 * si no se puede, lo descarga normal.
 */
export async function descargarPdf(fecha, r) {
  const doc = armarPdf(fecha, r)
  const nombre = nombrePdf(fecha)
  const archivo = new File([doc.output('blob')], nombre, { type: 'application/pdf' })
  if (navigator.canShare?.({ files: [archivo] }) && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
    try { await navigator.share({ files: [archivo], title: nombre }); return } catch (e) { if (e?.name === 'AbortError') return }
  }
  doc.save(nombre)
}
