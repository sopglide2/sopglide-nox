import { leer, guardar } from '@/lib/nube'

// Precios y producto de cada noche: en el equipo y en línea (Supabase).
const LLAVE_PRECIOS = 'nox-precios'
const llaveNoche = (fecha) => `nox-producto-${fecha}`

export const cargarPrecios = () => leer(LLAVE_PRECIOS, {})
export const guardarPrecios = (p) => guardar(LLAVE_PRECIOS, p)
export const cargarProductoNoche = (fecha) => leer(llaveNoche(fecha))
export const guardarProductoNoche = (fecha, datos) => guardar(llaveNoche(fecha), datos)
