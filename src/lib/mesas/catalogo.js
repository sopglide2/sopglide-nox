// Áreas, cuentas y combos de la preventa de mesas de Pacha Sunset.

export const AREAS = [
  { id: 'pacha', nombre: 'Pacha', mesas: 10 },
  { id: 'parrales', nombre: 'Parrales', mesas: 19 },
  { id: 'lounge', nombre: 'Lounge', mesas: 11 },
  { id: 'camel', nombre: 'Camel', mesas: 3 },
  { id: 'cholet', nombre: 'Cholet', mesas: 13 },
  { id: 'vip', nombre: 'VIP', mesas: 8 },
  { id: 'extra', nombre: 'Extra', mesas: 9 },
]

export const CUENTAS = [
  { id: 'ps', nombre: 'Pacha Sunset', corto: 'Sunset' },
  { id: 'parthium', nombre: 'Parthium', corto: 'Parthium' },
  { id: 'mama', nombre: 'MAMA', corto: 'MAMA' },
]

/** Combos (los mismos de Jarvis). pm = la mitad es de MAMA. */
export const COMBOS = [
  { id: 'cumple', nombre: 'Cumpleañero', precio: 980 },
  { id: 'pm', nombre: 'Pachamama', precio: 1300, pm: true },
  { id: 'pmcumple', nombre: 'Pachamama Cumpleañero', precio: 1300, pm: true },
  { id: 'cumplejager', nombre: 'Cumpleañero Jager', precio: 1680 },
  { id: 'jager', nombre: 'Jager', precio: 700 },
  { id: 'cascabel', nombre: 'Cascabel', precio: 800 },
  { id: 'banx', nombre: 'Banx', precio: 500 },
  { id: 'pack', nombre: 'Pack', precio: 200 },
  { id: 'trivia', nombre: 'Trivia', precio: 100 },
]
export const combo = (id) => COMBOS.find((c) => c.id === id)

/** Precio del combo Pachamama. Con comisión también entra como 1200, 1000 o 900. */
export const PACHAMAMA = 1300

export const area = (id) => AREAS.find((a) => a.id === id)
export const cuenta = (id) => CUENTAS.find((c) => c.id === id)
export const nombreMesa = (m) => `${area(m.area)?.nombre ?? m.area}${m.numero ? ' ' + m.numero : ''}`
export const llaveMesa = (areaId, numero) => `${areaId}-${numero}`
