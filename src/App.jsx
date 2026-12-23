import { useState } from 'react'
import Inicio from '@/screens/Inicio.jsx'
import Acceso from '@/screens/Acceso.jsx'
import { useAuth } from '@/providers/AuthProvider'

// Sin sesión (o sin permiso) → Acceso. Con permiso, Acceso hace su salida
// (la hoja clara baja) y recién entonces aparece el inicio de sábados.
export default function App() {
  const { sesion, acceso, recuperando } = useAuth()
  const dentro = Boolean(sesion && acceso && !recuperando)
  const [salio, setSalio] = useState(false)
  if (!dentro && salio) setSalio(false)
  if (!dentro || !salio) return <Acceso entrando={dentro} onListo={() => setSalio(true)} />
  return <Inicio />
}
