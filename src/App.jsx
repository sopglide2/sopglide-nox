import Inicio from '@/screens/Inicio.jsx'
import Acceso from '@/screens/Acceso.jsx'
import { useAuth } from '@/providers/AuthProvider'

// Sin sesión (o sin permiso) → Acceso. Con permiso → inicio de sábados.
export default function App() {
  const { sesion, acceso } = useAuth()
  if (!sesion || !acceso) return <Acceso />
  return <Inicio />
}
