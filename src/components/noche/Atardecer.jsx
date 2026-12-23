import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'

/*
 * Geometría del arco, en % de la caja del cielo.
 * Ancho (iPad): medio óvalo de izquierda a derecha, el horizonte abajo.
 * Angosto (celular): el arco baja por la izquierda y las partes se leen a la derecha.
 */
const ANCHO = {
  angulos: [152, 121, 90, 59, 28],
  punto: (a) => [50 + 40 * Math.cos((a * Math.PI) / 180), 100 - 78 * Math.sin((a * Math.PI) / 180)],
  inicio: 172, // el sol sale de aquí (casi en el horizonte)
}
const ANGOSTO = {
  angulos: [24, 57, 90, 123, 156],
  punto: (a) => [12 + 26 * Math.sin((a * Math.PI) / 180), 50 - 44 * Math.cos((a * Math.PI) / 180)],
  inicio: 4,
}

const trazo = (g, desde, hasta) => {
  const pasos = 48
  let d = ''
  for (let k = 0; k <= pasos; k++) {
    const [x, y] = g.punto(desde + ((hasta - desde) * k) / pasos)
    d += `${k ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)} `
  }
  return d
}

function useAngosto() {
  const q = '(max-width: 639px)'
  const [v, setV] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const f = () => setV(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return v
}

/**
 * Las cinco partes en el arco de un atardecer. El sol avanza hasta donde llegó
 * la noche (cuántas partes ya se mandaron) y se refleja en el mar de abajo.
 * Tocar una parte lleva el sol hasta ella y la abre.
 *
 * partes: [{ id, nombre, monto, lista, abre }]
 */
export default function Atardecer({ partes, activa, retraso = 0, onAbrir, children }) {
  const angosto = useAngosto()
  const g = angosto ? ANGOSTO : ANCHO
  const scope = useRef(null)
  const sol = useRef({ a: g.inicio })
  const yendo = useRef(false)

  const listas = partes.filter((p) => p.lista).length
  // Hasta dónde llegó el sol: nada mandado = en el horizonte; todo = en la última parte.
  const meta = listas ? g.angulos[0] + ((g.angulos[4] - g.angulos[0]) * (listas - 1)) / 4 : g.inicio

  const ponerSol = () => {
    const el = scope.current
    if (!el) return
    const [x, y] = g.punto(sol.current.a)
    gsap.set(el.querySelectorAll('[data-sol]'), { left: `${x}%`, top: `${y}%` })
    gsap.set(el.querySelector('[data-reflejo]'), { left: `${x}%` })
  }
  // El trazo encendido sigue al sol solo hasta la meta.
  const ponerTrazo = (hasta) => {
    const el = scope.current?.querySelector('[data-hecho]')
    if (el) el.setAttribute('d', listas ? trazo(g, g.angulos[0], hasta) : '')
  }

  useGSAP(() => {
    const quieto = prefersReducedMotion()
    sol.current.a = quieto ? meta : g.inicio
    ponerSol()
    ponerTrazo(quieto ? meta : g.angulos[0])
    if (quieto) return
    const tl = gsap.timeline({ delay: retraso })
    tl.fromTo('[data-base]', { opacity: 0 }, { opacity: 1, duration: 0.6 })
      .fromTo('[data-est]', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.22, ease: 'expo.out' }, 0.1)
      .fromTo('[data-pt]', { scale: 0 }, { scale: 1, duration: 0.6, stagger: 0.22, ease: 'back.out(3)' }, 0.15)
      .to(sol.current, {
        a: meta, duration: 1.8, ease: 'power2.inOut',
        onUpdate: () => {
          ponerSol()
          const a = sol.current.a
          const pasado = angosto ? a >= g.angulos[0] : a <= g.angulos[0]
          ponerTrazo(listas && pasado ? a : g.angulos[0])
        },
      }, 0.1)
      .fromTo('[data-sol]', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.1)
    gsap.to('[data-falta]', { scale: 1.25, repeat: -1, yoyo: true, duration: 0.7, ease: 'sine.inOut', delay: retraso + 2 })
    gsap.to('[data-halo]', { scale: 1.12, repeat: -1, yoyo: true, duration: 1.6, ease: 'sine.inOut', delay: retraso + 2 })
    gsap.utils.toArray('[data-onda]').forEach((o, k) => gsap.to(o, { x: 12, opacity: 0.25, repeat: -1, yoyo: true, duration: 1.4 + k * 0.2, ease: 'sine.inOut' }))
  }, { scope, dependencies: [angosto, listas], revertOnUpdate: true })

  // Al volver de una parte, el velo se cierra hacia su punto y el sol regresa a donde iba la noche.
  const punto = useRef(null)
  useEffect(() => {
    if (activa || !yendo.current) return
    yendo.current = false
    const velo = scope.current.querySelector('[data-velo]')
    const { x, y } = punto.current ?? { x: 0, y: 0 }
    const est = scope.current.querySelectorAll('[data-est]')
    if (prefersReducedMotion()) { gsap.set(velo, { autoAlpha: 0 }); return }
    gsap.timeline()
      .to(velo, { clipPath: `circle(0px at ${x}px ${y}px)`, duration: 0.9, ease: 'power2.inOut' })
      .set(velo, { autoAlpha: 0 })
      .to(est, { opacity: 1, duration: 0.6 }, 0.6)
      .to(sol.current, { a: meta, duration: 1.6, ease: 'power2.inOut', onUpdate: ponerSol }, 0.6)
  }, [activa]) // eslint-disable-line react-hooks/exhaustive-deps

  // Tocar una parte: el sol se desliza hasta ella, un anillo sale del punto
  // y el color de su pantalla crece desde ahí hasta cubrir todo; recién entonces se abre.
  const abrir = (p, i, boton) => {
    if (!p.abre || yendo.current) return
    yendo.current = true
    if (prefersReducedMotion()) { onAbrir(p.id); return }
    const pt = boton.querySelector('[data-pt]').getBoundingClientRect()
    const x = pt.left + pt.width / 2
    const y = pt.top + pt.height / 2
    punto.current = { x, y }
    const velo = scope.current.querySelector('[data-velo]')
    const anillo = scope.current.querySelector('[data-anillo]')
    const otros = [...scope.current.querySelectorAll('[data-est]')].filter((b) => b !== boton)
    const lejos = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    gsap.timeline({ onComplete: () => onAbrir(p.id) })
      .to(sol.current, { a: g.angulos[i], duration: 1.1, ease: 'power2.inOut', onUpdate: ponerSol })
      .to(otros, { opacity: 0.3, duration: 0.6 }, 0)
      .fromTo(anillo, { left: x, top: y, scale: 0.3, autoAlpha: 0.9 }, { scale: 3.2, autoAlpha: 0, duration: 1.2, ease: 'power2.out' }, 0.9)
      .set(velo, { autoAlpha: 1, background: p.id === 'producto' ? '#0b2c4c' : '#dcf0fb', clipPath: `circle(0px at ${x}px ${y}px)` }, 1.0)
      .to(velo, { clipPath: `circle(${lejos}px at ${x}px ${y}px)`, duration: 1.0, ease: 'power2.inOut' }, 1.0)
  }

  return (
    <div ref={scope} className="relative flex min-h-0 flex-1 flex-col">
      <div data-velo className="invisible fixed inset-0 z-[55]" />
      <span data-anillo className="pointer-events-none invisible fixed z-[56] size-14 -translate-1/2 rounded-full border-2 border-sky-100" />
      {/* Cielo */}
      <div className="relative min-h-[380px] flex-1">
        <div data-sol data-halo className="pointer-events-none absolute size-[300px] -translate-1/2 rounded-full bg-[radial-gradient(circle,rgb(56_189_248/0.35),transparent_65%)] md:size-[420px]" />
        <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="atardecer-g" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#e0f2fe" />
              <stop offset="1" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          <path data-base d={trazo(g, g.angulos[0], g.angulos[4])} fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="2" strokeDasharray="3 9" vectorEffect="non-scaling-stroke" />
          <path data-hecho fill="none" stroke="url(#atardecer-g)" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div data-sol className="pointer-events-none absolute size-[90px] -translate-1/2 rounded-full bg-[radial-gradient(circle,#fff_0%,#e0f2fe_30%,rgb(125_211_252/0.6)_55%,transparent_72%)] md:size-[120px]" />

        {partes.map((p, i) => {
          const [x, y] = g.punto(g.angulos[i])
          return (
            <button
              key={p.id}
              type="button"
              data-est
              disabled={!p.abre}
              onClick={(e) => abrir(p, i, e.currentTarget)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={cn(
                'absolute flex min-h-11 text-white',
                angosto
                  ? '-translate-y-1/2 -ml-[11px] items-center gap-3 text-left'
                  : '-mt-[11px] w-[180px] -translate-x-1/2 flex-col items-center text-center',
              )}
            >
              <span
                data-pt
                data-falta={p.lista ? undefined : ''}
                className={cn(
                  'block size-[22px] shrink-0 rounded-full',
                  p.lista ? 'bg-sky-50 shadow-[0_0_0_6px_rgb(255_255_255/0.12),0_0_24px_#7dd3fc]' : 'border-2 border-dashed border-warn',
                )}
              />
              <span className={cn(!angosto && 'mt-3')}>
                <span className="block text-[20px] leading-tight font-black tracking-[-0.035em] md:text-[24px]">{p.nombre}</span>
                <span className={cn('tabular block text-[14px] font-bold md:text-[17px]', p.lista ? 'text-white/70' : 'text-amber-400')}>
                  {p.lista ? (p.monto ? bs(p.monto) : 'Enviado') : 'Falta'}
                  {p.abre && <span className="text-white/45"> ›</span>}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {/* Mar: el reflejo del sol y lo de abajo (total, resumen) */}
      <div className="relative border-t border-sky-200/30 bg-[linear-gradient(180deg,#0b2c4c,#061221)]">
        <div data-reflejo className="pointer-events-none absolute top-0 h-full w-[180px] -translate-x-1/2 overflow-hidden opacity-40 sm:opacity-100">
          <div className="absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_50%_100%_at_50%_0,rgb(186_230_253/0.45),transparent_70%)]" />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <span key={k} data-onda className="absolute left-1/2 h-[2px] -translate-x-1/2 rounded-full bg-sky-200/50" style={{ top: 18 + k * 22, width: 110 - k * 13 }} />
          ))}
        </div>
        <div className="relative mx-auto max-w-[1240px] px-4 pt-5 pb-[max(20px,env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-10">{children}</div>
      </div>
    </div>
  )
}
