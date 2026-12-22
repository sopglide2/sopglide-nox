// Áreas, cuentas y combos de la preventa de mesas de Pacha Sunset.

export const AREAS = [
  { id: 'pacha', nombre: 'Pacha', mesas: 10, dichos: ['pacha', 'pacha'] },
  { id: 'parrales', nombre: 'Parrales', mesas: 19, dichos: ['parrales', 'parral', 'parrale', 'barcelo', 'barcelos'] },
  { id: 'lounge', nombre: 'Lounge', mesas: 11, dichos: ['lounge', 'lounch', 'lonch', 'launch', 'lauch', 'lonje', 'lounges', 'launge'] },
  { id: 'camel', nombre: 'Camel', mesas: 3, dichos: ['camel', 'kamel', 'camell'] },
  { id: 'cholet', nombre: 'Cholet', mesas: 13, dichos: ['cholet', 'chole', 'chalet', 'cholett', 'sholet', 'yolet'] },
  { id: 'vip', nombre: 'VIP', mesas: 8, dichos: ['vip', 'bip', 'vi', 'v i p', 'uve i pe'] },
  { id: 'extra', nombre: 'Extra', mesas: 9, dichos: ['extra', 'extras'] },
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
