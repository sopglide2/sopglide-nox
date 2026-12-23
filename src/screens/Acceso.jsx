import { useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/AuthProvider'
import PachaLogo, { SopglideNox } from '@/components/ui/Logo'

// Neumorphism sobre la tarjeta hielo: luz arriba-izquierda, sombra abajo-derecha.
const SUPERFICIE = 'bg-[#e3eef6]'
const RELIEVE = 'shadow-[7px_7px_16px_#b3cbdc,-7px_-7px_16px_#ffffff]'
const HUNDIDO = 'shadow-[inset_5px_5px_11px_#bcd2e1,inset_-5px_-5px_11px_#ffffff]'

const MENSAJES = [
  [/invalid login/i, 'Correo o clave incorrectos'],
  [/already registered|already exists/i, 'Ese correo ya tiene cuenta'],
  [/signups? not allowed|disabled/i, 'Crear cuentas está cerrado'],
  [/password.*(6|short|weak)/i, 'La clave necesita 6 o más'],
  [/email.*(invalid|valid)/i, 'Revisa el correo'],
  [/rate limit|too many/i, 'Espera un minuto e intenta'],
]
const traducir = (m = '') => (MENSAJES.find(([re]) => re.test(m)) ?? [null, 'Sin conexión. Intenta de nuevo'])[1]

/** Entrar o crear cuenta. Una cuenta nueva no ve nada hasta que el dueño la apruebe. */
export default function Acceso() {
  const scope = useRef(null)
  const tarjeta = useRef(null)
  const { sesion, acceso, cargando, salir } = useAuth()
  const [modo, setModo] = useState('entrar')
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [msg, setMsg] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [revisarCorreo, setRevisarCorreo] = useState(false)
  const crear = modo === 'crear'
  const pantalla = cargando ? 'cargando' : sesion && !acceso ? 'espera' : revisarCorreo ? 'correo' : 'form'

  const quieto = () => prefersReducedMotion()

  // Entrada: la tarjeta sube desde el desenfoque y su contenido aparece en cascada.
  useGSAP(() => {
    if (quieto()) return
    gsap.fromTo('[data-cab]', { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out' })
    gsap.fromTo(tarjeta.current, { y: 46, scale: 0.94, opacity: 0, filter: 'blur(12px)' },
      { y: 0, scale: 1, opacity: 1, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', clearProps: 'filter' })
    gsap.fromTo('[data-a]', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06, delay: 0.18 })
    // Brillo que recorre el borde de la tarjeta, muy lento.
    gsap.to('[data-brillo]', { rotate: 360, duration: 9, ease: 'none', repeat: -1 })
  }, { scope, dependencies: [pantalla] })

  // Cambio Entrar ↔ Crear: la píldora se desliza y el campo Nombre se abre o se cierra.
  useGSAP(() => {
    const pildora = scope.current?.querySelector('[data-pildora]')
    const fila = scope.current?.querySelector('[data-nombre]')
    if (!pildora || !fila) return
    if (quieto()) { gsap.set(pildora, { xPercent: crear ? 100 : 0 }); gsap.set(fila, { height: crear ? 'auto' : 0, opacity: crear ? 1 : 0 }); return }
    gsap.to(pildora, { xPercent: crear ? 100 : 0, duration: 0.55, ease: 'back.out(1.6)' })
    gsap.to(fila, { height: crear ? 'auto' : 0, opacity: crear ? 1 : 0, marginTop: crear ? 0 : -14, duration: 0.5, ease: 'expo.out' })
    gsap.fromTo('[data-titulo]', { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'expo.out' })
  }, { scope, dependencies: [crear, pantalla] })

  const temblar = () => {
    if (quieto() || !tarjeta.current) return
    gsap.fromTo(tarjeta.current, { x: 0 }, { keyframes: { x: [-10, 9, -6, 4, 0] }, duration: 0.45, ease: 'power2.out' })
  }

  const cambiarModo = (m) => { if (m !== modo) { setModo(m); setMsg('') } }

  const enviar = async (e) => {
    e.preventDefault()
    if (ocupado) return
    if (crear && clave.length < 6) { setMsg('La clave necesita 6 o más'); temblar(); return }
    setOcupado(true); setMsg('')
    const email = correo.trim()
    const r = crear
      ? await supabase.auth.signUp({ email, password: clave, options: { data: { nombre: nombre.trim() } } })
      : await supabase.auth.signInWithPassword({ email, password: clave })
    setOcupado(false)
    if (r.error) { setMsg(traducir(r.error.message)); temblar(); return }
    // Si Supabase pide confirmar el correo, no hay sesión todavía.
    if (crear && !r.data.session) setRevisarCorreo(true)
  }

  return (
    <div ref={scope} className="relative flex min-h-dvh flex-col px-5 pt-[max(18px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))]">
      <header data-cab className="mx-auto flex w-full max-w-[1240px] items-center justify-between">
        <PachaLogo />
        <SopglideNox />
      </header>

      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-5 sm:py-8">
        {/* Halo celeste detrás de la tarjeta */}
        <div className="relative">
          <div aria-hidden className="pointer-events-none absolute -inset-y-10 inset-x-0 rounded-[60px] bg-[radial-gradient(60%_55%_at_50%_45%,rgb(56_189_248/0.35),transparent_70%)] blur-2xl" />

          <section ref={tarjeta} className={cn('relative overflow-hidden rounded-[36px] p-6 text-ink shadow-[0_40px_80px_-30px_rgb(0_10_25/0.85)] sm:p-8', SUPERFICIE)}>
            {/* Borde con brillo que gira */}
            <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[36px] p-px [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]">
              <div data-brillo className="absolute top-1/2 left-1/2 aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,rgb(56_189_248/0.9)_40deg,transparent_90deg,transparent_360deg)]" />
            </div>

            {pantalla === 'cargando' && (
              <div className="grid h-[340px] place-items-center">
                <span className={cn('grid h-20 w-20 place-items-center rounded-full', SUPERFICIE, RELIEVE)}>
                  <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-sky/25 border-t-sky" />
                </span>
              </div>
            )}

            {pantalla === 'espera' && (
              <Aviso icono="⏳" titulo="Esperando aprobación" texto={`${sesion?.user?.email ?? ''} ya tiene cuenta. El dueño debe aprobarla.`} boton="Salir" onBoton={salir} />
            )}

            {pantalla === 'correo' && (
              <Aviso icono="✉" titulo="Revisa tu correo" texto={`Confirma la cuenta desde ${correo.trim()} y vuelve a entrar.`} boton="Volver" onBoton={() => { setRevisarCorreo(false); setModo('entrar') }} />
            )}

            {pantalla === 'form' && (
              <form onSubmit={enviar} noValidate={false}>
                <div data-a className="flex items-center justify-between">
                  <p data-titulo className="text-[32px] leading-none font-black tracking-[-0.055em] sm:text-[36px]">{crear ? 'Crear cuenta' : 'Bienvenido'}</p>
                </div>
                <p data-a className="mt-2 text-[15px] font-medium text-mute">{crear ? 'Queda lista cuando el dueño la apruebe.' : 'Entra con tu correo.'}</p>

                {/* Selector Entrar / Crear */}
                <div data-a role="tablist" className={cn('relative mt-5 grid h-14 grid-cols-2 rounded-full p-1.5', SUPERFICIE, HUNDIDO)}>
                  <span data-pildora aria-hidden className={cn('absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-full', SUPERFICIE, RELIEVE)} />
                  {[['entrar', 'Entrar'], ['crear', 'Crear']].map(([k, t]) => (
                    <button key={k} type="button" role="tab" aria-selected={modo === k} onClick={() => cambiarModo(k)}
                      className={cn('relative z-10 min-h-11 rounded-full text-[15px] font-extrabold transition-colors duration-300', modo === k ? 'text-ink' : 'text-mute')}>
                      {t}
                    </button>
                  ))}
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:mt-6 sm:gap-3.5">
                  <div data-nombre className="h-0 overflow-hidden opacity-0" style={{ marginTop: -14 }}>
                    <Campo icono={<IconoPersona />} placeholder="Tu nombre" value={nombre} onChange={setNombre} autoComplete="name" required={crear} tabIndex={crear ? 0 : -1} />
                  </div>
                  <div data-a>
                    <Campo icono={<IconoCorreo />} type="email" inputMode="email" placeholder="Correo" value={correo} onChange={setCorreo} autoComplete={crear ? 'email' : 'username'} required />
                  </div>
                  <div data-a>
                    <Campo icono={<IconoCandado />} type={verClave ? 'text' : 'password'} placeholder="Clave" value={clave} onChange={setClave}
                      autoComplete={crear ? 'new-password' : 'current-password'} required
                      extra={
                        <button type="button" onClick={() => setVerClave((v) => !v)} aria-label={verClave ? 'Ocultar clave' : 'Ver clave'}
                          className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full text-mute transition-[box-shadow,color] duration-300', SUPERFICIE, verClave ? HUNDIDO + ' text-ocean' : RELIEVE)}>
                          <IconoOjo abierto={verClave} />
                        </button>
                      } />
                  </div>
                </div>

                <p data-a role="alert" className="mt-4 min-h-5 text-center text-[14px] font-bold text-[#e5484d]">{msg}</p>

                <div data-a className="mt-2">
                  <Boton ocupado={ocupado}>{crear ? 'Crear cuenta' : 'Entrar'}</Boton>
                </div>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}

/** Campo hundido: al enfocarlo se hunde más y se enciende un aro celeste. */
function Campo({ icono, extra, onChange, className, ...props }) {
  return (
    <label className={cn('group flex h-[60px] sm:h-16 items-center gap-3 rounded-[22px] pr-2.5 pl-5 transition-shadow duration-300',
      SUPERFICIE, HUNDIDO, 'focus-within:shadow-[inset_7px_7px_14px_#b3cbdc,inset_-7px_-7px_14px_#ffffff,0_0_0_2px_rgb(56_189_248/0.55),0_0_24px_-4px_rgb(56_189_248/0.6)]', className)}>
      <span className="text-mute transition-colors duration-300 group-focus-within:text-ocean">{icono}</span>
      <input {...props} onChange={(e) => onChange(e.target.value)}
        className="h-full min-w-0 flex-1 bg-transparent text-[17px] font-semibold text-ink placeholder:font-medium placeholder:text-[#8a9bb0] outline-none focus-visible:outline-none" />
      {extra}
    </label>
  )
}

/** Botón principal con relieve: al apretarlo se hunde; mientras carga, la flecha gira. */
function Boton({ ocupado, children }) {
  const ref = useRef(null)
  const { contextSafe } = useGSAP({ scope: ref })
  const brillo = contextSafe(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo(ref.current.querySelector('[data-luz]'), { xPercent: -120 }, { xPercent: 220, duration: 0.9, ease: 'power2.inOut' })
  })
  return (
    <button ref={ref} type="submit" disabled={ocupado} onPointerDown={brillo}
      className={cn('relative flex h-16 w-full items-center justify-between overflow-hidden rounded-full pr-2 pl-7 text-[18px] font-black tracking-[-0.02em] text-ink transition-[box-shadow,transform] duration-200',
        SUPERFICIE, RELIEVE, 'active:scale-[0.985] active:shadow-[inset_5px_5px_11px_#bcd2e1,inset_-5px_-5px_11px_#ffffff] disabled:opacity-80')}>
      <span data-luz aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.85),transparent)]" style={{ transform: 'translateX(-120%)' }} />
      <span className="relative">{ocupado ? 'Un momento…' : children}</span>
      <span className="relative grid h-12 w-12 place-items-center rounded-full bg-[radial-gradient(80%_80%_at_30%_20%,#7dd3fc,#0ea5e9)] text-white shadow-[0_10px_20px_-8px_rgb(14_165_233/0.9),inset_0_1px_0_rgb(255_255_255/0.6)]">
        {ocupado ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <IconoFlecha />}
      </span>
    </button>
  )
}

function Aviso({ icono, titulo, texto, boton, onBoton }) {
  return (
    <div className="flex flex-col items-center py-4 text-center">
      <span data-a className={cn('grid h-20 w-20 place-items-center rounded-full text-[30px]', SUPERFICIE, RELIEVE)}>{icono}</span>
      <p data-a className="mt-6 text-[30px] leading-none font-black tracking-[-0.05em]">{titulo}</p>
      <p data-a className="mt-3 max-w-[300px] text-[15px] font-medium break-words text-mute">{texto}</p>
      <button data-a type="button" onClick={onBoton}
        className={cn('mt-8 h-14 min-w-[160px] rounded-full px-8 text-[16px] font-extrabold transition-[box-shadow,transform] duration-200 active:scale-[0.98]', SUPERFICIE, RELIEVE, 'active:shadow-[inset_5px_5px_11px_#bcd2e1,inset_-5px_-5px_11px_#ffffff]')}>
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
