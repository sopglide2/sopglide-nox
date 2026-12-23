// Resumen de la noche: junta las cinco partes y saca la ganancia.
// Igual que la hoja "RESUMEN" del Excel (ventas + preventa − egresos),
// con dos arreglos: el producto se calcula bien (precio × usado) y
// el 50% de Pachamama, que es de MAMA, se aparta antes de la ganancia.
import { calcularMesas, pagado, estado, diferencia, pagosDe } from '../mesas/calculo.js'
import { AREAS, combo as comboDe, cuenta as cuentaDe } from '../mesas/catalogo.js'
import { calcularCaja } from '../caja/calculo.js'
import { calcularPagos, totalExtra } from '../personal/calculo.js'
import { calcularProducto } from '../producto/calculo.js'

const r2 = (n) => Math.round(n * 100) / 100
const num = (v) => Number(String(v ?? '').replace(',', '.').replace(/[^\d.]/g, '')) || 0

/**
 * datos: { mesas, caja, pagos, producto, precios } tal como los guarda cada parte.
 * Devuelve totales, la cascada (de lo que entra a la ganancia) y el detalle de cada parte.
 */
export function calcularResumen({ mesas, caja, pagos, producto, precios = {} } = {}) {
  const m = calcularMesas(mesas?.mesas ?? {})
  const c = calcularCaja(caja?.montos ?? {})
  const p = calcularPagos(pagos?.personal ?? [], pagos?.extras ?? [])
  const pr = producto?.usos ? calcularProducto(producto.usos, precios, producto.extras ?? []) : null
  const prodTotal = pr?.total ?? 0

  const ingresos = r2(c.total + m.cobrado)
  const egresos = r2(prodTotal + p.totalPersonal + p.totalExtras)
  const resultado = r2(ingresos - egresos) // lo mismo que daba el Excel
  const ganancia = r2(resultado - m.mama) // lo que queda para Pacha

  const enviadas = {
    ventas: !!caja?.enviado,
    mesas: !!mesas?.enviado,
    personal: !!pagos?.enviado,
    extras: !!pagos?.enviado,
    producto: !!producto?.enviado,
  }

  return {
    ventas: c.total,
    preventa: m.cobrado,
    producto: prodTotal,
    personal: p.totalPersonal,
    extras: p.totalExtras,
    mama: m.mama,
    ingresos,
    egresos,
    resultado,
    ganancia,
    cascada: [
      { id: 'ventas', nombre: 'Ventas', monto: c.total },
      { id: 'mesas', nombre: 'Mesas', monto: m.cobrado },
      { id: 'producto', nombre: 'Producto', monto: -prodTotal },
      { id: 'personal', nombre: 'Personal', monto: -p.totalPersonal },
      { id: 'extras', nombre: 'Extras', monto: -p.totalExtras },
      { id: 'mama', nombre: '50% MAMA', monto: -m.mama },
    ],
    enviadas,
    faltan: Object.entries(enviadas).filter(([, v]) => !v).map(([k]) => k),
    detalle: {
      caja: c,
      cajaMontos: caja?.montos ?? {},
      productoExtras: producto?.extras ?? [],
      mesas: { ...m, filas: filasMesas(mesas?.mesas ?? {}) },
      pagos: {
        ...p,
        personal: (pagos?.personal ?? []).filter((x) => num(x.monto) > 0).map((x) => ({ nombre: x.nombre?.trim() || '—', monto: num(x.monto), firma: x.firma })),
        extras: (pagos?.extras ?? []).filter((x) => totalExtra(x) > 0).map((x) => ({ nombre: x.concepto?.trim() || '—', monto: totalExtra(x), firma: x.firma })),
      },
      producto: pr,
    },
  }
}

const NOTA = { despues: 'Paga después', comision: 'Comisión', falta: 'Falta' }

/** Mesas ocupadas en el orden del Excel (área y número), con lo que hace falta para la lista. */
export function filasMesas(mesas) {
  const orden = (id) => AREAS.findIndex((a) => a.id === id)
  return Object.values(mesas)
    .filter((x) => pagado(x) > 0)
    .sort((a, b) => orden(a.area) - orden(b.area) || (a.numero ?? 0) - (b.numero ?? 0))
    .map((x) => {
      const cuentas = [...new Set(pagosDe(x).map((pg) => pg.cuenta || 'ps'))]
      const e = estado(x)
      return {
        area: x.area,
        numero: x.numero,
        cliente: x.cliente?.trim() || '',
        combo: comboDe(x.combo)?.nombre ?? '',
        pm: !!comboDe(x.combo)?.pm,
        cuenta: cuentas.map((k) => cuentaDe(k)?.corto ?? k).join(' + '),
        monto: pagado(x),
        nota: NOTA[e] ? `${NOTA[e]} ${diferencia(x)}` : '',
      }
    })
}
