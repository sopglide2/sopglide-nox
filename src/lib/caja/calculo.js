// Caja de la noche: lo que entró en las cajas y en la puerta.
// Igual que las hojas "Ingresos x venta" y "Mov efectivo" del Excel:
// se cargan 5 montos y "Mov efectivo" solo los agrupa por destino (sin contar dos veces).

export const CAMPOS = [
  { id: 'efectivo', nombre: 'Efectivo', grupo: 'cajas', destino: 'efectivo' },
  { id: 'tarjeta', nombre: 'Tarjetas', grupo: 'cajas', destino: 'tarjeta' },
  { id: 'qr', nombre: 'QR', grupo: 'cajas', destino: 'qr' },
  { id: 'cover', nombre: 'Cover', grupo: 'puerta', destino: 'efectivo' },
  { id: 'guardarropia', nombre: 'Guardarropía', grupo: 'puerta', destino: 'efectivo' },
]

export const GRUPOS = [
  { id: 'cajas', nombre: 'Cajas' },
  { id: 'puerta', nombre: 'Puerta' },
]

const num = (v) => Number(String(v ?? '').replace(/[^\d.]/g, '')) || 0
const r2 = (n) => Math.round(n * 100) / 100

/** Totales de la caja: total de ventas y cuánto va a cada destino. */
export function calcularCaja(montos = {}) {
  const destino = { efectivo: 0, tarjeta: 0, qr: 0 }
  let total = 0
  for (const c of CAMPOS) {
    const m = num(montos[c.id])
    total += m
    destino[c.destino] += m
  }
  return {
    total: r2(total),
    efectivo: r2(destino.efectivo),
    tarjeta: r2(destino.tarjeta),
    qr: r2(destino.qr),
    cargados: CAMPOS.filter((c) => num(montos[c.id]) > 0).length,
  }
}

const llave = (fecha) => `nox-caja-${fecha}`
export const cargarCaja = (fecha) => { try { return JSON.parse(localStorage.getItem(llave(fecha))) } catch { return null } }
export const guardarCaja = (fecha, datos) => localStorage.setItem(llave(fecha), JSON.stringify(datos))
