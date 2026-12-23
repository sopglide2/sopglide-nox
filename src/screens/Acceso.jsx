import { useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/AuthProvider'
import PachaLogo, { SopglideNox } from '@/components/ui/Logo'

const CAMPO = 'h-14 w-full border-b border-white/20 bg-transparent text-[18px] font-semibold text-white placeholder:text-white/35 outline-none transition-colors focus:border-sky'

/** Entrar con correo y clave (cuentas de PayPos agregadas a nox_miembros). */
export default function Acceso() {
  const scope = useRef(null)
  const { sesion, acceso, cargando, salir } = useAuth()
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [msg, setMsg] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const sinPermiso = !cargando && sesion && !acceso

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-a]', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.07 })
  }, { scope, dependencies: [sinPermiso] })

  const entrar = async (e) => {
    e.preventDefault()
    if (ocupado) return
    setOcupado(true); setMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email: correo.trim(), password: clave })
    setOcupado(false)
    if (error) setMsg(/invalid/i.test(error.message) ? 'Correo o clave incorrectos' : 'Sin conexión. Intenta de nuevo')
  }

  return (
    <div ref={scope} className="relative flex min-h-dvh flex-col px-6 pt-[max(18px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))]">
      <header data-a className="mx-auto flex w-full max-w-[1240px] items-center justify-between">
        <PachaLogo />
        <SopglideNox />
      </header>

      <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
        {cargando ? (
          <span data-a className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-sky" />
        ) : sinPermiso ? (
          <div className="text-white">
            <p data-a className="text-[34px] leading-none font-black tracking-[-0.05em]">Sin acceso</p>
            <p data-a className="mt-3 text-[16px] text-white/60">Pide a la admin que te agregue.</p>
            <button data-a type="button" onClick={salir} className="mt-8 h-12 rounded-full border border-white/20 px-6 text-[15px] font-bold text-white">Salir</button>
          </div>
        ) : (
          <form onSubmit={entrar} className="text-white">
            <p data-a className="text-[44px] leading-[0.95] font-black tracking-[-0.06em]">Entrar</p>
            <input data-a className={cn(CAMPO, 'mt-8')} type="email" autoComplete="username" inputMode="email" placeholder="Correo" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
            <input data-a className={cn(CAMPO, 'mt-3')} type="password" autoComplete="current-password" placeholder="Clave" value={clave} onChange={(e) => setClave(e.target.value)} required />
            <div data-a className="mt-8 flex items-center justify-between gap-4">
              <p className="min-h-5 text-[14px] font-semibold text-warn" role="alert">{msg}</p>
              <button type="submit" disabled={ocupado} aria-label="Entrar"
                className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-sky text-[26px] font-black text-abyss shadow-[0_16px_34px_-12px_rgb(56_189_248/0.9)] transition-transform active:scale-95 disabled:opacity-60">
                {ocupado ? <span className="h-6 w-6 animate-spin rounded-full border-2 border-abyss/30 border-t-abyss" /> : '→'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
