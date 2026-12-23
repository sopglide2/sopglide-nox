// Cuadre de la preventa, como lo haría el contador:
// cobrado por cuenta y área, lo que falta cobrar, comisiones y el 50% de Pachamama.
import { AREAS, CUENTAS, COMBOS, combo as comboDe } from './catalogo.js'

const r2 = (n) => Math.round(n * 100) / 100
const num = (x) => Number(x) || 0

/** Pagos de una mesa: formato simple { monto, cuenta } o lista { pagos: [...] }. */
export const pagosDe = (m) => (m?.pagos ? m.pagos : m?.monto ? [{ monto: m.monto, cuenta: m.cuenta || 'ps' }] : [])

/** Suma de los pagos de una mesa. */
export const pagado = (m) => r2(pagosDe(m).reduce((s, p) => s + num(p.monto), 0))

/** Combo que corresponde a un monto exacto (980 → Cumpleañero, 1300 → Pachamama…). */
export const comboPorMonto = (monto) => COMBOS.find((c) => c.precio === num(monto) && c.id !== 'pmcumple')?.id ?? null

/** Precio del combo elegido (o null). */
export const precio = (m) => comboDe(m?.combo)?.precio ?? null

/** Lo que falta para completar el combo (0 si está completo o no hay combo). */
export const diferencia = (m) => {
  const p = precio(m)
  return p == null ? 0 : Math.max(0, r2(p - pagado(m)))
}

/**
 * Estado de una mesa:
 * libre · pagada · falta (entró menos y no se dijo por qué) · despues (paga después) · comision
 */
export function estado(m) {
  if (!m || !pagado(m)) return 'libre'
  if (!diferencia(m)) return 'pagada'
  if (m.resto === 'despues') return 'despues'
  if (m.resto === 'comision') return 'comision'
  return 'falta'
}

/** Qué le falta a una mesa con pagos para estar lista. */
export function faltan(m) {
  const f = []
  if (!m.combo) f.push('combo')
  if (!m.cliente?.trim()) f.push('nombre')
  if (estado(m) === 'falta') f.push('¿paga después o comisión?')
  return f
}

/**
 * Totales de la noche. `mesas` es un objeto { 'pacha-2': mesa, ... }.
 * Pachamama: el 50% de lo cobrado es de MAMA. Si entró a Pacha Sunset, ese 50%
 * pasa a MAMA; si entró a otra cuenta, el 50% vuelve a Pacha Sunset.
 */
export function calcularMesas(mesas) {
  const lista = Object.values(mesas ?? {}).filter((m) => pagado(m) > 0)
  const porArea = Object.fromEntries(AREAS.map((a) => [a.id, 0]))
  const porCuenta = Object.fromEntries(CUENTAS.map((c) => [c.id, 0]))
  let cobrado = 0, pachamama = 0, aMama = 0, aSunset = 0, mamaAPacha = 0, parthiumAPacha = 0, parthiumAMama = 0, porCobrar = 0, comision = 0, sinResolver = 0
  for (const m of lista) {
    const pm = !!comboDe(m.combo)?.pm
    for (const p of pagosDe(m)) {
      const monto = num(p.monto)
      const c = p.cuenta || 'ps'
      cobrado += monto
      porCuenta[c] = (porCuenta[c] ?? 0) + monto
      if (m.area in porArea) porArea[m.area] += monto
      if (pm) {
        pachamama += monto
        if (c === 'ps') aMama += monto / 2
        else aSunset += monto / 2
        if (c === 'mama') mamaAPacha += monto / 2
        if (c === 'parthium') { parthiumAPacha += monto / 2; parthiumAMama += monto / 2 }
      }
    }
    const e = estado(m)
    if (e === 'despues') porCobrar += diferencia(m)
    if (e === 'comision') comision += diferencia(m)
    if (e === 'falta') sinResolver += 1
  }
  return {
    cobrado: r2(cobrado),
    porArea: Object.fromEntries(Object.entries(porArea).map(([k, v]) => [k, r2(v)])),
    porCuenta: Object.fromEntries(Object.entries(porCuenta).map(([k, v]) => [k, r2(v)])),
    pachamama: r2(pachamama),
    mama: r2(pachamama / 2),
    aMama: r2(aMama),
    aSunset: r2(aSunset),
    // Quién envía la mitad de Pachamama a quién (dueño, 23/12):
    // entró a Pacha → Pacha manda 50% a MAMA; entró a MAMA → MAMA manda 50% a Pacha;
    // entró a Parthium → Parthium manda una mitad a MAMA y la otra a Pacha.
    envios: [
      { de: 'Pacha Sunset', a: 'MAMA', monto: r2(aMama) },
      { de: 'MAMA', a: 'Pacha Sunset', monto: r2(mamaAPacha) },
      { de: 'Parthium', a: 'MAMA', monto: r2(parthiumAMama) },
      { de: 'Parthium', a: 'Pacha Sunset', monto: r2(parthiumAPacha) },
    ].filter((e) => e.monto > 0),
    porCobrar: r2(porCobrar),
    comision: r2(comision),
    sinResolver,
    ocupadas: lista.length,
    // Lo que debe quedar en Pacha Sunset: lo que entró, menos el 50% que pasa a MAMA,
    // más el 50% que vuelve de las otras cuentas.
    saldoSunset: r2((porCuenta.ps ?? 0) - aMama + aSunset),
  }
}

/** Convierte el formato viejo (lista de mesas dictadas) al nuevo (objeto por mesa). */
export function migrar(guardado) {
  if (!guardado) return {}
  if (!Array.isArray(guardado.mesas)) return guardado.mesas ?? {}
  const out = {}
  for (const v of guardado.mesas) {
    if (!v.area || !v.numero) continue
    const k = `${v.area}-${v.numero}`
    const m = out[k] ?? { area: v.area, numero: v.numero, combo: v.combo ?? null, cliente: v.cliente ?? '', pagos: [], resto: null }
    if (v.monto) m.pagos.push({ monto: v.monto, cuenta: v.cuenta || 'ps' })
    out[k] = m
  }
  return out
}
