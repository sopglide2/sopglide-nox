// Guardado en este equipo (localStorage) hasta que Nox use Supabase.
const LLAVE_PRECIOS = 'nox-precios'
const llaveNoche = (fecha) => `nox-producto-${fecha}`

const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def } catch { return def } }

export const cargarPrecios = () => leer(LLAVE_PRECIOS, {})
export const guardarPrecios = (p) => localStorage.setItem(LLAVE_PRECIOS, JSON.stringify(p))
export const cargarProductoNoche = (fecha) => leer(llaveNoche(fecha), null)
export const guardarProductoNoche = (fecha, datos) => localStorage.setItem(llaveNoche(fecha), JSON.stringify(datos))
