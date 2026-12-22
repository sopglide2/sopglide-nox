// Fechas locales (sin UTC) para el calendario de sábados.

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

const dos = (n) => String(n).padStart(2, '0')

/** '2026-12-19' a partir de una fecha local. */
export const clave = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`

/** Todos los sábados del mes (mes 0-11). */
export function sabadosDelMes(anio, mes) {
  const out = []
  const d = new Date(anio, mes, 1)
  d.setDate(1 + ((6 - d.getDay() + 7) % 7))
  while (d.getMonth() === mes) {
    out.push(new Date(d))
    d.setDate(d.getDate() + 7)
  }
  return out
}

/** Días enteros de hoy a la fecha (negativo si ya pasó). */
export function diasHasta(fecha, hoy = new Date()) {
  const a = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const b = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())
  return Math.round((b - a) / 86400000)
}

/** Mueve un mes hacia adelante o atrás: {anio, mes}. */
export function moverMes({ anio, mes }, paso) {
  const d = new Date(anio, mes + paso, 1)
  return { anio: d.getFullYear(), mes: d.getMonth() }
}

export const MESES_CORTOS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

/** Sábados desde `antes` meses atrás hasta `despues` meses adelante del mes de `hoy`. */
export function sabadosAlrededor(hoy, antes = 2, despues = 2) {
  const out = []
  for (let k = -antes; k <= despues; k++) {
    const { anio, mes } = moverMes({ anio: hoy.getFullYear(), mes: hoy.getMonth() }, k)
    out.push(...sabadosDelMes(anio, mes))
  }
  return out
}
