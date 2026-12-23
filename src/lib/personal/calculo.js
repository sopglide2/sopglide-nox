// Pagos al personal y gastos extra de la noche.
// Personal: nombre + monto + firma. Extras: concepto + cantidad × precio + firma.

const num = (v) => Number(String(v ?? '').replace(',', '.').replace(/[^\d.]/g, '')) || 0
const r2 = (n) => Math.round(n * 100) / 100

/** Total de un gasto extra: "Almuerzo 12 × 20" = 240. Sin cantidad cuenta como 1. */
export const totalExtra = (e) => r2((num(e.cantidad) || 1) * num(e.precio))

/** Totales de la planilla y cuántas firmas faltan. */
export function calcularPagos(personal = [], extras = []) {
  const p = personal.filter((x) => num(x.monto) > 0)
  const e = extras.filter((x) => totalExtra(x) > 0)
  const totalPersonal = r2(p.reduce((s, x) => s + num(x.monto), 0))
  const totalExtras = r2(e.reduce((s, x) => s + totalExtra(x), 0))
  const filas = [...p, ...e]
  return {
    totalPersonal,
    totalExtras,
    total: r2(totalPersonal + totalExtras),
    filas: filas.length,
    firmadas: filas.filter((x) => x.firma?.trazos?.length).length,
  }
}

let n = 0
export const nuevaFila = (tipo) => ({ id: `${tipo}-${Date.now().toString(36)}-${(n++).toString(36)}`, tipo })

// Guardado en este equipo hasta tener Supabase.
const llave = (fecha) => `nox-pagos-${fecha}`
export const cargarPagos = (fecha) => { try { return JSON.parse(localStorage.getItem(llave(fecha))) } catch { return null } }
export const guardarPagos = (fecha, datos) => localStorage.setItem(llave(fecha), JSON.stringify(datos))
