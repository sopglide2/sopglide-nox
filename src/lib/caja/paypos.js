// Cierres de caja de PayPos Pacha Sunset → los 5 montos de "Caja de la noche".
// Cada cierre (una caja) trae lo contado: billetes, QR, tarjetas y extras
// (guardarropía, QR barra, cover efectivo, cover QR). Aquí se suman todas las cajas.

const n = (v) => Number(v) || 0
const suma = (lista) => (Array.isArray(lista) ? lista.reduce((a, v) => a + n(v), 0) : n(lista))
const r2 = (x) => Math.round(x * 100) / 100

/** Montos de un cierre (su `detalle`). */
export function montosDeCierre(d = {}) {
  const ex = d.extras ?? {}
  const cortes = Array.isArray(d.cortes) ? d.cortes : []
  return {
    efectivo: cortes.reduce((a, c) => a + n(c.corte) * n(c.cantidad), 0),
    tarjeta: n(d.tarjeta_caja) + suma(d.tarjeta_meseros),
    qr: suma(d.qr_caja) + suma(d.qr_meseros) + n(ex.qr_barra),
    cover: n(ex.cover_efectivo) + n(ex.cover_qr),
    coverQr: n(ex.cover_qr),
    guardarropia: n(ex.guardarropia),
  }
}

/** Suma todas las cajas cerradas de la noche. Devuelve null si no hay cierres. */
export function sumarCierres(filas = []) {
  const validas = filas.filter(Boolean)
  if (!validas.length) return null
  const t = { efectivo: 0, tarjeta: 0, qr: 0, cover: 0, coverQr: 0, guardarropia: 0 }
  for (const f of validas) {
    const m = montosDeCierre(f.detalle ?? f.resumen?.detalle ?? f)
    for (const k in t) t[k] += m[k]
  }
  for (const k in t) t[k] = r2(t[k])
  return { ...t, cajas: validas.length }
}

/** Montos como los guarda la pantalla Caja (texto sin decimales, como se escribe). */
export const montosParaCaja = (s) => ({
  efectivo: String(Math.round(s.efectivo)),
  tarjeta: String(Math.round(s.tarjeta)),
  qr: String(Math.round(s.qr)),
  cover: String(Math.round(s.cover)),
  guardarropia: String(Math.round(s.guardarropia)),
  coverQr: String(Math.round(s.coverQr)),
})

// Cover y guardarropía a veces se anotan fuera de PayPos: si PayPos trae 0, se deja lo escrito.
const SOLO_SI_HAY = new Set(['cover', 'guardarropia'])

/**
 * Junta lo de PayPos con lo que ya estaba. Un monto corregido a mano
 * (en `manuales`) no se pisa. Devuelve los montos nuevos.
 */
export function mezclarConPaypos(montos = {}, manuales = [], suma) {
  if (!suma) return montos
  const dePaypos = montosParaCaja(suma)
  const out = { ...montos }
  for (const [id, v] of Object.entries(dePaypos)) {
    const campo = id === 'coverQr' ? 'cover' : id
    if (manuales.includes(campo)) continue
    if (SOLO_SI_HAY.has(campo) && !Number(dePaypos[campo])) continue
    out[id] = v
  }
  return out
}
