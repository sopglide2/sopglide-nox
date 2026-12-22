// Convertir lo que se dicta ("Pacha 2, 980, cuenta Pacha Sunset, José Benito")
// en una mesa: área, número, monto, cuenta, cliente y si es Pachamama.
import { AREAS, COMBOS, CUENTAS, PACHAMAMA } from './catalogo.js'

const DICHOS_AREA = AREAS.flatMap((a) => a.dichos).filter((d) => !d.includes(' ')).join('|')
const sinTildes = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const UNIDADES = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21, veintidos: 22, veintitres: 23,
  veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
}
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 }
const CENTENAS = {
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500,
  seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900,
}

const valor = (w) => UNIDADES[w] ?? DECENAS[w] ?? CENTENAS[w] ?? (w === 'mil' ? 1000 : null)
const orden = (w) => (w === 'mil' ? 4 : CENTENAS[w] != null ? 3 : DECENAS[w] != null ? 2 : 1)

/** "pacha dos novecientos ochenta" → "pacha 2 980". */
export function numerosEnPalabras(texto) {
  const pal = texto.split(/\s+/).filter(Boolean)
  const out = []
  let actual = null // { total, parcial, ultimo }
  const cerrar = () => { if (actual) { out.push(String(actual.total + actual.parcial)); actual = null } }
  for (let i = 0; i < pal.length; i++) {
    const w = pal[i]
    // "ochenta y cinco": la "y" solo une decena + unidad
    if (w === 'y' && actual && actual.ultimo === 2 && UNIDADES[pal[i + 1]] != null && UNIDADES[pal[i + 1]] < 10) continue
    const v = valor(w)
    if (v == null) { cerrar(); out.push(w); continue }
    const o = orden(w)
    if (w === 'mil') {
      if (!actual) actual = { total: 0, parcial: 1, ultimo: 1 }
      if (actual.total) { cerrar(); actual = { total: 1000, parcial: 0, ultimo: 4 }; continue }
      actual = { total: (actual.parcial || 1) * 1000, parcial: 0, ultimo: 4 }
      continue
    }
    if (actual && o < actual.ultimo && !(actual.ultimo === 2 && v >= 10)) {
      actual.parcial += v; actual.ultimo = o
      continue
    }
    cerrar()
    actual = { total: 0, parcial: v, ultimo: o }
  }
  cerrar()
  return out.join(' ')
}

const RELLENO = new Set([
  'cuenta', 'de', 'del', 'la', 'el', 'en', 'a', 'al', 'nombre', 'combo', 'mesa', 'mesas', 'bs', 'bolivianos',
  'pagado', 'pagada', 'y', 'coma', 'cliente', 'titular', 'monto', 'por', 'con', 'que', 'es',
  'numero', 'num', 'nro', 'punto', 'entro', 'deposito', 'transferencia', 'qr',
])

function limpiar(texto) {
  let t = sinTildes(String(texto).toLowerCase())
  t = t.replace(/(\d)[.,](\d{3})\b/g, '$1$2') // 1.300 → 1300
  t = t.replace(/[,;:.!?¿¡"()]/g, ' ')
  t = t.replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2')
  t = t.replace(/\s+/g, ' ').trim()
  // "lounge cinco mil trescientos" es mesa 5 y 1300, no 5300
  t = t.replace(new RegExp(`\\b(${DICHOS_AREA}) (\\S+) mil\\b`, 'g'), (todo, a, n) => (UNIDADES[n] != null || /^\d+$/.test(n) ? `${a} ${n} § mil` : todo))
  t = numerosEnPalabras(t)
  // Frases de varias palabras a una sola marca
  t = ` ${t} `
    .replace(/ pacha ?(sun ?set|sanset|san set|sunsets|sun set|sansed|sunset) /g, ' §cuenta:ps ')
    .replace(/ (sun ?set|sanset) /g, ' §cuenta:ps ')
    .replace(/ (pacha ?mama|pachamamas|pacha mamas) /g, ' §pm ')
    .replace(/ (parthium|partium|partiun|parthiun|pathium|parti um|part hium|partium|bartium|parzium|parthum) /g, ' §cuenta:parthium ')
    .replace(/ (mama|mamas) /g, ' §cuenta:mama ')
    .replace(/ (v i p|uve i pe) /g, ' vip ')
    .replace(/ paga despues /g, ' §parcial ')
    .replace(/ (cumpleanero|cumpleanera|cumpleaneros|cumpleanos|cumple|cumples) /g, ' §cumple ')
    .replace(/ (jager|jagger|yager|jaguer|jaeger|yeguer|jeger) /g, ' §jager ')
    .replace(/ (cascabel|cascabeles) /g, ' §combo:cascabel ')
    .replace(/ (banx|banks|bans|banco x) /g, ' §combo:banx ')
    .replace(/ (pack|pak|paq) /g, ' §combo:pack ')
    .replace(/ (trivia|trivias) /g, ' §combo:trivia ')
  return t.trim().split(/\s+/).filter(Boolean)
}

const AREA_DE = new Map(AREAS.flatMap((a) => a.dichos.map((d) => [d, a.id])))
const titulo = (s) => s.split(' ').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')

/** Parte un dictado con varias mesas ("pacha 2 980 ... lounge 5 1300 ...") en una por mesa. */
export function separarMesas(texto) {
  const pal = limpiar(texto)
  const grupos = []
  for (const w of pal) {
    if (AREA_DE.has(w) || !grupos.length) grupos.push([])
    grupos[grupos.length - 1].push(w)
  }
  return grupos
}

/** Combo según las marcas dichas (§pm, §cumple, §jager, §combo:x). */
function comboDe(pal) {
  const t = new Set(pal)
  if (t.has('§pm')) return t.has('§cumple') ? 'pmcumple' : 'pm'
  if (t.has('§cumple')) return t.has('§jager') ? 'cumplejager' : 'cumple'
  if (t.has('§jager')) return 'jager'
  const otro = pal.find((w) => w.startsWith('§combo:'))
  return otro ? otro.slice(7) : null
}

const comboPorMonto = (monto) => COMBOS.find((c) => c.precio === monto && c.id !== 'pmcumple')?.id ?? null

function mesaDesdePalabras(pal, original) {
  const m = { area: null, numero: null, monto: null, cuenta: null, combo: null, cliente: '', pm: false }
  const resto = []
  for (let i = 0; i < pal.length; i++) {
    const w = pal[i]
    if (AREA_DE.has(w) && !m.area) {
      m.area = AREA_DE.get(w)
      const n = Number(pal[i + 1])
      const max = AREAS.find((a) => a.id === m.area).mesas
      if (Number.isInteger(n) && n >= 1 && n <= Math.max(max, 30)) { m.numero = n; i++ }
      continue
    }
    if (w.startsWith('§cuenta:')) { m.cuenta = w.slice(8); continue }
    if (w === '§pm') { m.pm = true; continue }
    if (w === '§parcial' || w === '§' || w === '§cumple' || w === '§jager' || w.startsWith('§combo:')) continue
    if (/^\d+$/.test(w)) {
      const n = Number(w)
      if (n >= 50 && m.monto == null) m.monto = n
      continue
    }
    resto.push(w)
  }
  const cliente = resto.filter((w) => !RELLENO.has(w) && w.length > 1)
  m.cliente = titulo(cliente.join(' '))
  // Recupera tildes del texto original cuando la palabra estaba tal cual
  if (original) {
    const conTilde = new Map(String(original).split(/[\s,.;:]+/).map((w) => [sinTildes(w.toLowerCase()), w]))
    m.cliente = titulo(m.cliente.split(' ').map((w) => conTilde.get(w.toLowerCase()) ?? w).join(' '))
  }
  m.combo = comboDe(pal) ?? comboPorMonto(m.monto)
  m.pm = m.combo === 'pm' || m.combo === 'pmcumple' || m.monto === PACHAMAMA
  if (m.pm && !m.combo) m.combo = 'pm'
  return m
}

/** Lo dictado → lista de mesas (normalmente una). */
export function leerDictado(texto) {
  return separarMesas(texto)
    .map((g) => mesaDesdePalabras(g, texto))
    .filter((m) => m.area || m.monto)
}

/** Qué le falta a una mesa leída. */
export function faltan(m) {
  const f = []
  if (!m.area) f.push('mesa')
  if (!m.monto) f.push('monto')
  if (!m.cliente) f.push('nombre')
  return f
}

/* ---------- Paso a paso: Nox pregunta y se escucha una cosa por vez ---------- */

export const PASOS = [
  { id: 'mesa', pregunta: '¿Qué mesa?', ejemplo: 'Pacha 2' },
  { id: 'monto', pregunta: '¿Cuánto pagó?', ejemplo: '980' },
  { id: 'cuenta', pregunta: '¿A qué cuenta?', ejemplo: 'Pacha Sunset, Parthium o MAMA' },
  { id: 'combo', pregunta: '¿Qué combo?', ejemplo: 'Cumpleañero, Pachamama, Jager…' },
  { id: 'cliente', pregunta: '¿A nombre de quién?', ejemplo: 'José Benito' },
]

const lleno = (m, paso) => (paso === 'mesa' ? !!m.area : paso === 'cuenta' ? !!m.cuenta : paso === 'combo' ? !!m.combo : !!m[paso])

/** Primer paso que todavía falta, o null si la mesa está completa. */
export const siguientePaso = (m) => PASOS.find((p) => !lleno(m, p.id))?.id ?? null

/**
 * Lee la respuesta de un paso y la junta con la mesa.
 * Si la persona dijo de más ("pacha 2 980 sunset"), se aprovecha todo.
 * Devuelve { mesa, entendido }.
 */
export function responderPaso(paso, texto, mesa) {
  const m = { ...mesa }
  const pal = limpiar(texto)
  if (paso === 'cliente') {
    const nombre = titulo(
      String(texto).replace(/^(a nombre de|nombre de|nombre|titular|cliente|es|de)\s+/i, '').replace(/[.,;:!?¿¡]/g, ' ').replace(/\s+/g, ' ').trim(),
    )
    if (!nombre) return { mesa: m, entendido: false }
    m.cliente = nombre
    return { mesa: m, entendido: true }
  }
  const leida = mesaDesdePalabras(pal, texto)
  const comboDicho = comboDe(pal)
  if (paso === 'monto' && !leida.monto) {
    // "novecientos" o "50": cualquier número sirve como monto en este paso
    const n = pal.map(Number).find((x) => Number.isFinite(x) && x > 0)
    if (n) leida.monto = n
  }
  if (paso === 'cuenta' && !leida.cuenta && (pal.includes('pacha') || pal.includes('principal'))) leida.cuenta = 'ps'
  if (paso === 'mesa' && leida.area) { m.area = leida.area; m.numero = leida.numero }
  if ((paso === 'mesa' || paso === 'monto') && leida.monto) m.monto = leida.monto
  if (leida.cuenta) m.cuenta = leida.cuenta
  if (comboDicho) m.combo = comboDicho
  m.pm = m.combo === 'pm' || m.combo === 'pmcumple'
  const entendido = paso === 'mesa' ? !!leida.area : paso === 'monto' ? !!leida.monto : paso === 'cuenta' ? !!leida.cuenta : !!comboDicho
  return { mesa: m, entendido }
}

export const cuentaNombre = (id) => CUENTAS.find((c) => c.id === id)?.nombre
