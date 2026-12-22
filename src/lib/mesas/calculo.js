// Cuadre de la preventa: total por área, por cuenta y el 50% de Pachamama.
import { AREAS, CUENTAS } from './catalogo.js'

const r2 = (n) => Math.round(n * 100) / 100

/**
 * Pachamama: el 50% de lo cobrado es de MAMA.
 * Si entró a Pacha Sunset, el 50% pasa a MAMA; si entró a otra cuenta,
 * el 50% vuelve a Pacha Sunset.
 */
export function calcularMesas(mesas) {
  const porArea = Object.fromEntries(AREAS.map((a) => [a.id, 0]))
  const porCuenta = Object.fromEntries(CUENTAS.map((c) => [c.id, 0]))
  let total = 0
  let pachamama = 0
  let aMama = 0 // Pacha Sunset → MAMA
  let aSunset = 0 // otra cuenta → Pacha Sunset
  for (const m of mesas) {
    const monto = Number(m.monto) || 0
    total += monto
    if (m.area in porArea) porArea[m.area] += monto
    const c = m.cuenta || 'ps'
    porCuenta[c] = (porCuenta[c] ?? 0) + monto
    if (m.pm) {
      pachamama += monto
      if (c === 'ps') aMama += monto / 2
      else aSunset += monto / 2
    }
  }
  return {
    total: r2(total),
    porArea,
    porCuenta,
    pachamama: r2(pachamama),
    mama: r2(pachamama / 2),
    aMama: r2(aMama),
    aSunset: r2(aSunset),
    mesas: mesas.length,
  }
}

/** Mesas ordenadas por área y número, como en el Excel. */
export function ordenar(mesas) {
  const pos = Object.fromEntries(AREAS.map((a, i) => [a.id, i]))
  return [...mesas].sort((a, b) => (pos[a.area] ?? 99) - (pos[b.area] ?? 99) || (a.numero ?? 0) - (b.numero ?? 0))
}
