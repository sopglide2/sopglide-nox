import { createClient } from '@supabase/supabase-js'

// Mismo Supabase que PayPos Pacha Sunset: así Nox lee los cierres de caja.
// Solo la clave PÚBLICA (rol anon). Sin sesión no se puede leer nada:
// todas las tablas de Nox tienen RLS y piden ser miembro.
const URL = 'https://czpzkkakhdcwhbclhugk.supabase.co'
const CLAVE_PUBLICA = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6cHpra2FraGRjd2hiY2xodWdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM2MTA0MzIsImV4cCI6MjA4OTE4NjQzMn0.dfUGsaZxg16X_S0uuGmCSvVTSGXVnwRGpBDqda5Z1P8'

export const supabase = createClient(URL, CLAVE_PUBLICA, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nox-sesion' },
})
