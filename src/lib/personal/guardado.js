import { leer, guardar } from '@/lib/nube'

// En el equipo y en línea (Supabase).
const llave = (fecha) => `nox-pagos-${fecha}`
export const cargarPagos = (fecha) => leer(llave(fecha))
export const guardarPagos = (fecha, datos) => guardar(llave(fecha), datos)
