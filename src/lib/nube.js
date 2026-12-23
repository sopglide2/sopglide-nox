import { supabase } from '@/lib/supabase'

// Guardado en línea de Nox.
// Cada dato es una llave (nox-mesas-2026-12-19, nox-precios…) con su valor.
// Se guarda al instante en el equipo (funciona sin internet) y se sube a
// Supabase (tabla nox_datos). Al entrar y al abrir un sábado se baja lo último.

const NO_SUBIR = new Set(['nox-fondo', 'nox-sesion', 'nox-sesion-v2', 'nox-pendientes', 'nox-acceso', 'nox-migrado-v2'])
const ES_DATO = /^nox-[a-z]+(-\d{4}-\d{2}-\d{2})?$/
const LLAVE_PENDIENTES = 'nox-pendientes'
const pendientes = new Set(leer(LLAVE_PENDIENTES, []))
let reloj = null
let subiendo = false

export function leer(llave, porDefecto = null) {
  try { return JSON.parse(localStorage.getItem(llave)) ?? porDefecto } catch { return porDefecto }
}

/** Guarda en el equipo y deja la llave lista para subir. */
export function guardar(llave, datos) {
  localStorage.setItem(llave, JSON.stringify(datos))
  if (NO_SUBIR.has(llave)) return
  pendientes.add(llave)
  recordarPendientes()
  programar(700)
}

function recordarPendientes() {
  localStorage.setItem(LLAVE_PENDIENTES, JSON.stringify([...pendientes]))
}

function programar(ms) {
  clearTimeout(reloj)
  reloj = setTimeout(subir, ms)
}

/** Sube lo que falta. Si no hay internet, reintenta solo. */
export async function subir() {
  if (subiendo || !pendientes.size) return
  const { data } = await supabase.auth.getSession()
  if (!data.session) return
  subiendo = true
  const llaves = [...pendientes]
  const filas = llaves.map((llave) => ({ llave, datos: leer(llave) })).filter((f) => f.datos != null)
  for (const k of llaves) if (leer(k) == null) pendientes.delete(k) // nada que subir
  if (!filas.length) { subiendo = false; recordarPendientes(); return }
  const { error } = await supabase.from('nox_datos').upsert(filas)
  subiendo = false
  if (error) { programar(6000); return }
  // Solo se borran las que no cambiaron mientras subían.
  for (const f of filas) {
    if (localStorage.getItem(f.llave) === JSON.stringify(f.datos)) pendientes.delete(f.llave)
  }
  recordarPendientes()
  if (pendientes.size) programar(300)
}

/** Baja de Supabase. Con `fecha` ('2026-12-19') solo lo de ese sábado. */
export async function bajar(fecha) {
  let q = supabase.from('nox_datos').select('llave, datos')
  if (fecha) q = q.like('llave', `%-${fecha}`)
  const { data, error } = await q
  if (error) return false
  for (const f of data) {
    if (pendientes.has(f.llave)) continue // lo de este equipo aún no subió: manda lo local
    localStorage.setItem(f.llave, JSON.stringify(f.datos))
  }
  return true
}

/**
 * Una sola vez por equipo, al entrar a la base nueva (jarvis-mesas): todo lo que
 * este equipo tenga guardado queda para subir, así no se pierde nada de antes.
 */
export function prepararMudanza() {
  if (localStorage.getItem('nox-migrado-v2')) return
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && ES_DATO.test(k) && !NO_SUBIR.has(k)) pendientes.add(k)
  }
  recordarPendientes()
  localStorage.setItem('nox-migrado-v2', '1')
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => programar(200))
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') subir() })
}
