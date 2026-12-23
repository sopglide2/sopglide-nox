// Edge Function "nox-cierres" — se despliega en el Supabase de PayPos Pacha (SopScan).
// Devuelve los cierres de caja de un sábado para Caja de la noche de Nox.
// Solo lee. No usa secretos compartidos: la persona manda su sesión de Nox
// (proyecto jarvis-mesas) y aquí se pregunta a ese proyecto si es miembro de Nox
// con permiso de caja. Sin sesión válida no devuelve nada.
import { createClient } from 'npm:@supabase/supabase-js@2'

const NOX_URL = 'https://uyzkbalryhbgrzkgpczq.supabase.co'
const NOX_CLAVE_PUBLICA = 'sb_publishable_egtcv3kijPOuVpgX0W7N9Q_ebmBSezB'
const ORIGENES = ['https://sopglide2.github.io', 'http://localhost:5173', 'http://localhost:4173']

const cors = (origen: string | null) => ({
  'Access-Control-Allow-Origin': origen && ORIGENES.includes(origen) ? origen : ORIGENES[0],
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
})

Deno.serve(async (req) => {
  const h = cors(req.headers.get('Origin'))
  const res = (cuerpo: unknown, status = 200) =>
    new Response(JSON.stringify(cuerpo), { status, headers: { ...h, 'Content-Type': 'application/json' } })
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h })
  if (req.method !== 'POST') return res({ error: 'método' }, 405)

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return res({ error: 'sin sesión' }, 401)

  let fecha = ''
  try { fecha = String((await req.json())?.fecha ?? '') } catch { /* cuerpo vacío */ }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return res({ error: 'fecha' }, 400)

  // ¿Es miembro de Nox con permiso de caja? (lo responde el proyecto de Nox con su sesión)
  const nox = createClient(NOX_URL, NOX_CLAVE_PUBLICA, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data: acceso, error: e1 } = await nox.rpc('nox_mi_acceso')
  const puede = !e1 && acceso && (acceso.rol === 'admin' || (acceso.partes ?? []).includes('caja'))
  if (!puede) return res({ error: 'sin acceso' }, 403)

  const pos = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await pos.rpc('nox_cierres_servicio', { p_fecha: fecha })
  if (error) return res({ error: 'no se pudo leer' }, 500)
  return res(data ?? [])
})
