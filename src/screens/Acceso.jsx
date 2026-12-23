import { useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/AuthProvider'
import PachaLogo, { SopglideNox } from '@/components/ui/Logo'

// Neumorphism sobre la hoja hielo: luz arriba-izquierda, sombra abajo-derecha.
const HIELO = 'bg-[#e3eef6]'
const RELIEVE = 'shadow-[7px_7px_16px_#b3cbdc,-7px_-7px_16px_#ffffff]'
const HUNDIDO = 'shadow-[inset_5px_5px_11px_#bcd2e1,inset_-5px_-5px_11px_#ffffff]'
const APRETADO = 'active:shadow-[inset_5px_5px_11px_#bcd2e1,inset_-5px_-5px_11px_#ffffff]'

const MENSAJES = [
  [/invalid login/i, 'Correo o clave incorrectos'],
  [/already registered|already exists/i, 'Ya tiene cuenta. Entra con tu clave'],
  [/signups? not allowed|disabled/i, 'Crear cuentas está cerrado'],
  [/password.*(6|short|weak)/i, 'La clave necesita 6 o más'],
  [/email.*(invalid|valid)/i, 'Revisa el correo'],
  [/rate limit|too many/i, 'Espera un minuto e intenta'],
]
const traducir = (m = '') => (MENSAJES.find(([re]) => re.test(m)) ?? [null, 'Sin conexión. Intenta de nuevo'])[1]

/**
 * Acceso a pantalla completa: arriba la noche con la marca, abajo (o a la derecha
 * en iPad) una hoja clara con curva grande que sube al abrir. Entrar o crear cuenta;
 * la cuenta nueva no ve nada hasta que el dueño la apruebe.
 * entrando: ya hay permiso → la hoja baja y luego avisa con onListo.
 */
export default function Acceso({ entrando = false, onListo }) {
  const scope = useRef(null)
  const introHecha = useRef(false)
  const { sesion, cargando, salir, recuperando, listoRecuperar } = useAuth()
  const [modo, setModo] = useState('entrar')
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [msg, setMsg] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [revisarCorreo, setRevisarCorreo] = useState(false)
  const [olvido, setOlvido] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const crear = modo === 'crear'
  const fase = cargando ? 'cargando' : entrando ? 'salida' : 'abierto'
  const vista = recuperando && sesion ? 'nueva' : sesion && !entrando ? 'espera' : revisarCorreo || enviado ? 'correo' : olvido ? 'olvido' : 'form'

  const TEXTOS = {
    nueva: ['Clave nueva', 'También cambia tu clave de Jarvis.'],
    espera: ['En espera', 'El dueño debe aprobar tu cuenta.'],
    correo: ['Revisa tu correo', enviado ? 'Abre el enlace y pon tu clave nueva.' : 'Confirma y vuelve a entrar.'],
    olvido: ['Olvidé mi clave', 'Te mandamos un enlace al correo.'],
    form: crear ? ['Crear cuenta', 'Queda lista cuando el dueño la apruebe.'] : ['Entrar', 'Cierre de cada sábado.'],
  }
  const [titulo, sub] = TEXTOS[vista]

  // Abrir (la marca del centro se va, la hoja sube) y salir (la hoja baja).
  useGSAP(() => {
    const ancho = window.matchMedia('(min-width: 768px)').matches
    const fuera = ancho ? { xPercent: 100, yPercent: 0 } : { xPercent: 0, yPercent: 100 }
    const q = prefersReducedMotion()

    if (fase === 'cargando') {
      gsap.set('[data-hoja]', fuera)
      gsap.set('[data-noche]', { opacity: 0 })
      return
    }

    if (fase === 'salida') {
      if (q) { onListo?.(); return }
      const tl = gsap.timeline({ onComplete: () => onListo?.() })
      if (!introHecha.current) {
        tl.to('[data-splash]', { opacity: 0, scale: 0.92, duration: 0.5, ease: 'power2.in' })
      } else {
        tl.to('[data-a]', { opacity: 0, y: 12, duration: 0.25, stagger: 0.03, ease: 'power2.in' })
          .to('[data-hoja]', { ...fuera, duration: 0.75, ease: 'expo.in' }, '-=0.1')
          .to('[data-noche]', { opacity: 0, duration: 0.35 }, '-=0.3')
      }
      return
    }

    // Abierto
    if (introHecha.current) return
    introHecha.current = true
    if (q) {
      gsap.set('[data-splash]', { autoAlpha: 0 }); gsap.set('[data-hoja]', { xPercent: 0, yPercent: 0 }); gsap.set('[data-noche]', { opacity: 1 })
      return
    }
    gsap.timeline()
      .to('[data-splash]', { autoAlpha: 0, scale: 0.86, filter: 'blur(8px)', duration: 0.7, ease: 'power3.in' }, 0.25)
      .to('[data-noche]', { opacity: 1, duration: 0.6 }, 0.6)
      .fromTo('[data-hoja]', fuera, { xPercent: 0, yPercent: 0, duration: 1.15, ease: 'expo.out' }, 0.55)
      .fromTo('[data-t]', { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.8)
      .fromTo('[data-a]', { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06 }, 0.95)
  }, { scope, dependencies: [fase] })

  // Entrar ↔ Crear: la píldora se desliza, el título cambia desde abajo y Nombre se abre.
  useGSAP(() => {
    if (introHecha.current && !prefersReducedMotion()) {
      gsap.fromTo('[data-t]', { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05 })
      gsap.fromTo('[data-a]', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out', stagger: 0.04, overwrite: 'auto' })
    }
    const pildora = scope.current?.querySelector('[data-pildora]')
    const fila = scope.current?.querySelector('[data-nombre]')
    if (!pildora || !fila) return
    if (prefersReducedMotion() || !introHecha.current) {
      gsap.set(pildora, { xPercent: crear ? 100 : 0 })
      gsap.set(fila, { height: crear ? 'auto' : 0, opacity: crear ? 1 : 0, marginTop: crear ? 0 : -12 })
      return
    }
    gsap.to(pildora, { xPercent: crear ? 100 : 0, duration: 0.55, ease: 'back.out(1.6)' })
    gsap.to(fila, { height: crear ? 'auto' : 0, opacity: crear ? 1 : 0, marginTop: crear ? 0 : -12, duration: 0.5, ease: 'expo.out' })
  }, { scope, dependencies: [crear, vista] })

  const temblar = () => {
    if (prefersReducedMotion()) return
    gsap.fromTo(scope.current.querySelector('[data-form]'), { x: 0 }, { keyframes: { x: [-10, 9, -6, 4, 0] }, duration: 0.45, ease: 'power2.out' })
  }

  const pedirEnlace = async (e) => {
    e.preventDefault()
    if (ocupado) return
    setOcupado(true); setMsg('')
    const { error } = await supabase.auth.resetPasswordForEmail(correo.trim(), { redirectTo: location.origin + import.meta.env.BASE_URL })
    setOcupado(false)
    if (error) { setMsg(traducir(error.message)); temblar(); return }
    setEnviado(true)
  }

  const guardarClave = async (e) => {
    e.preventDefault()
    if (ocupado) return
    if (clave.length < 6) { setMsg('La clave necesita 6 o más'); temblar(); return }
    setOcupado(true); setMsg('')
    const { error } = await supabase.auth.updateUser({ password: clave })
    setOcupado(false)
    if (error) { setMsg(/different|same/i.test(error.message) ? 'Usa una clave distinta a la anterior' : traducir(error.message)); temblar(); return }
    setClave(''); listoRecuperar()
  }

  const volver = () => { setOlvido(false); setEnviado(false); setRevisarCorreo(false); setModo('entrar'); setMsg('') }

  const cambiarModo = (m) => { if (m !== modo) { setModo(m); setMsg('') } }

  const enviar = async (e) => {
    e.preventDefault()
    if (ocupado) return
    if (crear && clave.length < 6) { setMsg('La clave necesita 6 o más'); temblar(); return }
    setOcupado(true); setMsg('')
    const email = correo.trim()
    const r = crear
      ? await supabase.auth.signUp({ email, password: clave, options: { data: { nombre: nombre.trim() }, emailRedirectTo: location.origin + import.meta.env.BASE_URL } })
      : await supabase.auth.signInWithPassword({ email, password: clave })
    setOcupado(false)
    if (r.error && crear && /already/i.test(r.error.message)) { setModo('entrar'); setClave(''); setMsg(traducir(r.error.message)); return }
    if (r.error) { setMsg(traducir(r.error.message)); temblar(); return }
    // Correo que ya tiene cuenta (p. ej. de Jarvis): Supabase puede responder sin error
    // pero sin identidades. Se pasa a Entrar con el aviso.
    if (crear && r.data.user && r.data.user.identities?.length === 0) {
      setModo('entrar'); setClave(''); setMsg('Ya tiene cuenta. Entra con tu clave'); return
    }
    if (crear && !r.data.session) setRevisarCorreo(true) // Supabase pide confirmar el correo
  }

  return (
    <div ref={scope} className="relative flex min-h-dvh flex-col overflow-hidden md:h-dvh md:flex-row">
      {/* Marca al centro mientras carga; se va cuando sube la hoja */}
      <div data-splash className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-6">
        <PachaLogo className="scale-[1.6]" />
        <div className="mt-6"><SopglideNox /></div>
        <span className={cn('mt-2 h-1 w-24 overflow-hidden rounded-full bg-white/15 transition-opacity', cargando ? 'opacity-100' : 'opacity-0')}>
          <span className="block h-full w-1/3 animate-[nox-carga_1.1s_ease-in-out_infinite] rounded-full bg-sky" />
        </span>
      </div>

      {/* Noche: marca y título */}
      <div data-noche className="relative flex flex-col px-6 pt-[max(18px,env(safe-area-inset-top))] pb-7 md:w-[46%] md:px-12 md:pb-14">
        <header className="flex items-center justify-between">
          <PachaLogo />
          <SopglideNox />
        </header>
        <div className="mt-7 md:mt-auto">
          <p className="overflow-hidden pb-1"><span data-t className="block text-[46px] leading-[0.95] font-black tracking-[-0.06em] text-white md:text-[88px]">{titulo}</span></p>
          <p className="mt-2 overflow-hidden"><span data-t className="block text-[16px] font-medium text-white/60 md:text-[20px]">{sub}</span></p>
        </div>
      </div>

      {/* Hoja clara con curva grande */}
      <section data-hoja className={cn('relative z-10 flex flex-1 flex-col rounded-tl-[clamp(64px,22vw,96px)] px-6 pt-9 pb-[max(22px,env(safe-area-inset-bottom))] text-ink shadow-[0_-30px_70px_-30px_rgb(0_8_20/0.8)] md:justify-center md:rounded-tl-[200px] md:px-16', HIELO)}>
        <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(60%_40%_at_90%_0%,rgb(255_255_255/0.9),transparent_70%)]" />
        <div data-form className="relative mx-auto w-full max-w-[420px]">
          {vista === 'espera' && (
            <Aviso icono="⏳" texto={sesion?.user?.email} boton="Salir" onBoton={salir} />
          )}
          {vista === 'correo' && (
            <Aviso icono="✉" texto={correo.trim()} boton="Volver" onBoton={volver} />
          )}
          {vista === 'olvido' && (
            <form onSubmit={pedirEnlace}>
              <div data-a>
                <Campo icono={<IconoCorreo />} type="email" inputMode="email" placeholder="Correo" value={correo} onChange={setCorreo} autoComplete="username" required />
              </div>
              <p role="alert" className="mt-4 min-h-5 text-center text-[14px] font-bold text-[#e5484d]">{msg}</p>
              <div data-a className="mt-3"><Boton ocupado={ocupado}>Enviar enlace</Boton></div>
              <div data-a className="mt-4 flex justify-center">
                <button type="button" onClick={volver} className="min-h-11 px-4 text-[15px] font-bold text-mute">Volver</button>
              </div>
            </form>
          )}
          {vista === 'nueva' && (
            <form onSubmit={guardarClave}>
              <div data-a>
                <Campo icono={<IconoCandado />} type={verClave ? 'text' : 'password'} placeholder="Clave nueva" value={clave} onChange={setClave} autoComplete="new-password" required
                  extra={<BotonOjo ver={verClave} onClick={() => setVerClave((v) => !v)} />} />
              </div>
              <p role="alert" className="mt-4 min-h-5 text-center text-[14px] font-bold text-[#e5484d]">{msg}</p>
              <div data-a className="mt-3"><Boton ocupado={ocupado}>Guardar clave</Boton></div>
            </form>
          )}
          {vista === 'form' && (
            <form onSubmit={enviar}>
              {/* Selector Entrar / Crear */}
              <div data-a role="tablist" className={cn('relative grid h-14 grid-cols-2 rounded-full p-1.5', HIELO, HUNDIDO)}>
                <span data-pildora aria-hidden className={cn('absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-full', HIELO, RELIEVE)} />
                {[['entrar', 'Entrar'], ['crear', 'Crear']].map(([k, t]) => (
                  <button key={k} type="button" role="tab" aria-selected={modo === k} onClick={() => cambiarModo(k)}
                    className={cn('relative z-10 min-h-11 rounded-full text-[15px] font-extrabold transition-colors duration-300', modo === k ? 'text-ink' : 'text-mute')}>
                    {t}
                  </button>
                ))}
              </div>

              <div className="mt-6 flex flex-col gap-3.5">
                <div data-nombre className="h-0 overflow-hidden opacity-0" style={{ marginTop: -12 }}>
                  <Campo icono={<IconoPersona />} placeholder="Tu nombre" value={nombre} onChange={setNombre} autoComplete="name" required={crear} tabIndex={crear ? 0 : -1} />
                </div>
                <div data-a>
                  <Campo icono={<IconoCorreo />} type="email" inputMode="email" placeholder="Correo" value={correo} onChange={setCorreo} autoComplete={crear ? 'email' : 'username'} required />
                </div>
                <div data-a>
                  <Campo icono={<IconoCandado />} type={verClave ? 'text' : 'password'} placeholder="Clave" value={clave} onChange={setClave}
                    autoComplete={crear ? 'new-password' : 'current-password'} required
                    extra={<BotonOjo ver={verClave} onClick={() => setVerClave((v) => !v)} />} />
                </div>
              </div>
              {!crear && (
                <div className="mt-1 flex justify-end">
                  <button type="button" onClick={() => { setOlvido(true); setMsg('') }} className="min-h-11 px-2 text-[14px] font-bold text-ocean">¿Olvidaste la clave?</button>
                </div>
              )}

              <p role="alert" className="mt-2 min-h-5 text-center text-[14px] font-bold text-[#e5484d]">{msg}</p>

              <div data-a className="mt-3">
                <Boton ocupado={ocupado}>{crear ? 'Crear cuenta' : 'Entrar'}</Boton>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  )
}

/** Campo hundido: al enfocarlo se hunde más y se enciende un aro celeste. */
function Campo({ icono, extra, onChange, ...props }) {
  return (
    <label className={cn('group flex h-[60px] items-center gap-3 rounded-[22px] pr-2 pl-5 transition-shadow duration-300 md:h-16', HIELO, HUNDIDO,
      'focus-within:shadow-[inset_7px_7px_14px_#b3cbdc,inset_-7px_-7px_14px_#ffffff,0_0_0_2px_rgb(56_189_248/0.55),0_0_24px_-4px_rgb(56_189_248/0.6)]')}>
      <span className="text-mute transition-colors duration-300 group-focus-within:text-ocean">{icono}</span>
      <input {...props} onChange={(e) => onChange(e.target.value)}
        className="h-full min-w-0 flex-1 bg-transparent text-[17px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-[#8a9bb0] focus-visible:outline-none" />
      {extra}
    </label>
  )
}

function BotonOjo({ ver, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label={ver ? 'Ocultar clave' : 'Ver clave'}
      className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full transition-[box-shadow,color] duration-300', HIELO, ver ? HUNDIDO + ' text-ocean' : RELIEVE + ' text-mute')}>
      <IconoOjo abierto={ver} />
    </button>
  )
}

/** Botón con relieve: al tocarlo se hunde y le pasa un brillo; al enviar se encoge a un círculo que gira. */
function Boton({ ocupado, children }) {
  const ref = useRef(null)
  const { contextSafe } = useGSAP(() => {
    const quieto = prefersReducedMotion()
    gsap.to(ref.current, { width: ocupado ? 64 : '100%', duration: quieto ? 0 : 0.55, ease: ocupado ? 'expo.inOut' : 'back.out(1.4)' })
    gsap.to(ref.current.querySelector('[data-txt]'), { opacity: ocupado ? 0 : 1, duration: quieto ? 0 : 0.2 })
  }, { scope: ref, dependencies: [ocupado] })
  const brillo = contextSafe(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo(ref.current.querySelector('[data-luz]'), { xPercent: -120 }, { xPercent: 320, duration: 0.9, ease: 'power2.inOut' })
  })
  return (
    <div className="flex justify-end">
      <button ref={ref} type="submit" disabled={ocupado} onPointerDown={brillo}
        className={cn('relative flex h-16 w-full items-center justify-between overflow-hidden rounded-full pr-2 pl-7 text-[18px] font-black tracking-[-0.02em] text-ink transition-[box-shadow,transform] duration-200 active:scale-[0.985]',
          HIELO, RELIEVE, APRETADO)}>
        <span data-luz aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/4 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.9),transparent)]" style={{ transform: 'translateX(-120%)' }} />
        <span data-txt className="absolute left-7 whitespace-nowrap">{children}</span>
        <span className="absolute top-2 right-2 grid h-12 w-12 place-items-center rounded-full bg-[radial-gradient(80%_80%_at_30%_20%,#7dd3fc,#0ea5e9)] text-white shadow-[0_10px_20px_-8px_rgb(14_165_233/0.9),inset_0_1px_0_rgb(255_255_255/0.6)]">
          {ocupado ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <IconoFlecha />}
        </span>
      </button>
    </div>
  )
}

function Aviso({ icono, texto, boton, onBoton }) {
  return (
    <div className="flex flex-col items-center py-2 text-center">
      <span data-a className={cn('grid h-24 w-24 place-items-center rounded-full text-[34px]', HIELO, RELIEVE)}>{icono}</span>
      <p data-a className="mt-6 max-w-full text-[16px] font-bold break-words text-mute">{texto}</p>
      <button data-a type="button" onClick={onBoton}
        className={cn('mt-8 h-14 min-w-[170px] rounded-full px-8 text-[16px] font-extrabold transition-[box-shadow,transform] duration-200 active:scale-[0.98]', HIELO, RELIEVE, APRETADO)}>
        {boton}
      </button>
    </div>
  )
}

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const IconoCorreo = () => <svg {...svg}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>
const IconoCandado = () => <svg {...svg}><rect x="4.5" y="10.5" width="15" height="10" rx="3" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
const IconoPersona = () => <svg {...svg}><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></svg>
const IconoFlecha = () => <svg {...svg} width={22} height={22} strokeWidth={2.6}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
const IconoOjo = ({ abierto }) => abierto
  ? <svg {...svg}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
  : <svg {...svg}><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.1 6.1C3.5 7.9 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.9-2.1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
