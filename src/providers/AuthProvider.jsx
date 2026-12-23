import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { bajar, subir, prepararMudanza } from '@/lib/nube'

// Sesión de Supabase + qué puede ver la persona en Nox.
// acceso: null (sin permiso) | { rol: 'admin' } | { rol: 'parte', partes: [...] }
const Ctx = createContext(null)
const LLAVE_ACCESO = 'nox-acceso'
// Se lee al cargar, antes de que Supabase limpie la dirección.
const VOLVIO_DEL_CORREO = typeof location !== 'undefined' && /type=recovery/.test(location.hash)

export function AuthProvider({ children }) {
  const [estado, setEstado] = useState({ cargando: true, sesion: null, acceso: null })

  useEffect(() => {
    let vivo = true
    const revisar = async (sesion) => {
      if (!sesion) { localStorage.removeItem(LLAVE_ACCESO); vivo && setEstado({ cargando: false, sesion: null, acceso: null }); return }
      const recuperando = VOLVIO_DEL_CORREO || undefined
      // Entra al instante con el último acceso conocido; se confirma por detrás.
      const previo = JSON.parse(localStorage.getItem(LLAVE_ACCESO) || 'null')
      if (previo) vivo && setEstado((e) => ({ recuperando: e.recuperando ?? recuperando, cargando: false, sesion, acceso: previo }))
      const { data, error } = await supabase.rpc('nox_mi_acceso')
      if (!vivo) return
      if (error) { if (!previo) setEstado((e) => ({ recuperando: e.recuperando ?? recuperando, cargando: false, sesion, acceso: null, error: true })); return }
      localStorage.setItem(LLAVE_ACCESO, JSON.stringify(data))
      setEstado((e) => ({ recuperando: e.recuperando ?? recuperando, cargando: false, sesion, acceso: data }))
      if (data) { prepararMudanza(); await bajar(); subir() }
    }
    supabase.auth.getSession().then(({ data }) => revisar(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((evento, sesion) => {
      // Volvió del enlace "Olvidé mi clave": primero pone la clave nueva.
      if (evento === 'PASSWORD_RECOVERY') setEstado((e) => ({ ...e, recuperando: true }))
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') revisar(sesion)
    })
    return () => { vivo = false; sub.subscription.unsubscribe() }
  }, [])

  const salir = () => supabase.auth.signOut()
  const listoRecuperar = () => setEstado((e) => ({ ...e, recuperando: false }))
  return <Ctx.Provider value={{ ...estado, salir, listoRecuperar }}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)

/** ¿Esta persona puede abrir esta parte? */
export const puede = (acceso, parte) =>
  acceso?.rol === 'admin' || (acceso?.partes ?? []).includes(parte)
