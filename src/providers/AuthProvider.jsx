import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { bajar, subir } from '@/lib/nube'

// Sesión de Supabase + qué puede ver la persona en Nox.
// acceso: null (sin permiso) | { rol: 'admin' } | { rol: 'parte', partes: [...] }
const Ctx = createContext(null)
const LLAVE_ACCESO = 'nox-acceso'

export function AuthProvider({ children }) {
  const [estado, setEstado] = useState({ cargando: true, sesion: null, acceso: null })

  useEffect(() => {
    let vivo = true
    const revisar = async (sesion) => {
      if (!sesion) { localStorage.removeItem(LLAVE_ACCESO); vivo && setEstado({ cargando: false, sesion: null, acceso: null }); return }
      // Entra al instante con el último acceso conocido; se confirma por detrás.
      const previo = JSON.parse(localStorage.getItem(LLAVE_ACCESO) || 'null')
      if (previo) vivo && setEstado({ cargando: false, sesion, acceso: previo })
      const { data, error } = await supabase.rpc('nox_mi_acceso')
      if (!vivo) return
      if (error) { if (!previo) setEstado({ cargando: false, sesion, acceso: null, error: true }); return }
      localStorage.setItem(LLAVE_ACCESO, JSON.stringify(data))
      setEstado({ cargando: false, sesion, acceso: data })
      if (data) { await bajar(); subir() }
    }
    supabase.auth.getSession().then(({ data }) => revisar(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') revisar(sesion)
    })
    return () => { vivo = false; sub.subscription.unsubscribe() }
  }, [])

  const salir = () => supabase.auth.signOut()
  return <Ctx.Provider value={{ ...estado, salir }}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)

/** ¿Esta persona puede abrir esta parte? */
export const puede = (acceso, parte) =>
  acceso?.rol === 'admin' || (acceso?.partes ?? []).includes(parte)
