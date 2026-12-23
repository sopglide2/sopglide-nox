import { leer, guardar } from '@/lib/nube'

// Mesas de cada sábado: en el equipo y en línea (Supabase).
const llave = (fecha) => `nox-mesas-${fecha}`
export const cargarMesas = (fecha) => leer(llave(fecha))
export const guardarMesas = (fecha, datos) => guardar(llave(fecha), datos)
