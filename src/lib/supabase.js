import { createClient } from '@supabase/supabase-js'

// Nox guarda sus datos en el proyecto jarvis-mesas (tablas nox_, aparte de Jarvis).
// Solo la clave PÚBLICA. Sin sesión no se puede leer nada: todas las tablas de
// Nox tienen RLS y piden estar en nox_miembros (una cuenta de Jarvis no basta).
const URL = 'https://uyzkbalryhbgrzkgpczq.supabase.co'
const CLAVE_PUBLICA = 'sb_publishable_egtcv3kijPOuVpgX0W7N9Q_ebmBSezB'

export const supabase = createClient(URL, CLAVE_PUBLICA, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nox-sesion-v2' },
})

// Cierres de caja: los da la Edge Function "nox-cierres" del Supabase de PayPos Pacha.
// Se le manda la sesión de Nox; ella revisa aquí que la persona tenga permiso de caja.
const CIERRES_URL = 'https://czpzkkakhdcwhbclhugk.supabase.co/functions/v1/nox-cierres'

/** Cierres de PayPos del sábado `fecha` ('2026-12-19'): [{ cerrado_en, detalle }]. */
export async function cierresPaypos(fecha) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) return { data: null, error: 'sin sesión' }
  try {
    const r = await fetch(CIERRES_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fecha }),
    })
    if (!r.ok) return { data: null, error: r.status }
    return { data: await r.json(), error: null }
  } catch (e) {
    return { data: null, error: e }
  }
}
