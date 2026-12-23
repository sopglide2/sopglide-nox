import { leer, guardar } from '@/lib/nube'

// En el equipo y en línea (Supabase).
const llave = (fecha) => `nox-caja-${fecha}`
export const cargarCaja = (fecha) => leer(llave(fecha))
export const guardarCaja = (fecha, datos) => guardar(llave(fecha), datos)
