// Mesas de cada sábado guardadas en este equipo hasta tener Supabase.
const llave = (fecha) => `nox-mesas-${fecha}`
export const cargarMesas = (fecha) => { try { return JSON.parse(localStorage.getItem(llave(fecha))) } catch { return null } }
export const guardarMesas = (fecha, datos) => localStorage.setItem(llave(fecha), JSON.stringify(datos))
