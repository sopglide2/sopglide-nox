import { useRef } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { ANCHO, ALTO, caminoTrazo, lineaDeTiempo, hastaMomento, duracion } from '@/lib/personal/firma'

const TINTA = '#16130f'

/** Firma ya hecha, quieta (en la fila). */
export function FirmaVista({ firma, className }) {
  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className={className} aria-label="Firma">
      {firma.trazos.map((t, i) => <path key={i} d={caminoTrazo(t, 2.2)} fill={TINTA} />)}
    </svg>
  )
}

/**
 * Hoja para firmar con el Apple Pencil (o el dedo).
 * Tinta con presión; al tocar "Listo" la firma se vuelve a escribir sola,
 * trazo por trazo, con una chispa en la punta, y recién ahí se guarda.
 */
export default function PadFirma({ inicial, pie, onListo, onBorrar }) {
  const scope = useRef(null)
  const svg = useRef(null)
  const capa = useRef(null)
  const vivo = useRef(null)
  const punta = useRef(null)
  const trazos = useRef(inicial?.trazos ?? [])
  const actual = useRef(null)
  const lapizVisto = useRef(false)
  const animando = useRef(false)

  const pintar = (lista) => {
    capa.current.innerHTML = lista.map((t) => `<path d="${caminoTrazo(t)}" fill="${TINTA}"/>`).join('')
  }

  useGSAP(() => { pintar(trazos.current) }, { scope })

  const punto = (e) => {
    const r = svg.current.getBoundingClientRect()
    return {
      x: Math.round(((e.clientX - r.left) / r.width) * ANCHO * 10) / 10,
      y: Math.round(((e.clientY - r.top) / r.height) * ALTO * 10) / 10,
      p: e.pointerType === 'pen' ? Math.round((e.pressure || 0.5) * 100) / 100 : 0.5,
      t: Math.round(e.timeStamp),
    }
  }

  const bajar = (e) => {
    if (animando.current) return
    if (e.pointerType === 'pen') lapizVisto.current = true
    else if (lapizVisto.current && e.pointerType === 'touch') return // la palma no dibuja
    e.preventDefault()
    try { svg.current.setPointerCapture(e.pointerId) } catch { /* sin captura */ }
    actual.current = { id: e.pointerId, lapiz: e.pointerType === 'pen', puntos: [punto(e)], listo: false }
    pintarVivo()
  }
  const mover = (e) => {
    const t = actual.current
    if (!t || t.id !== e.pointerId) return
    const eventos = e.nativeEvent.getCoalescedEvents?.() ?? [e]
    for (const ev of eventos.length ? eventos : [e]) t.puntos.push(punto(ev))
    pintarVivo()
  }
  const subir = (e) => {
    const t = actual.current
    if (!t || t.id !== e.pointerId) return
    actual.current = null
    const { id, ...limpio } = t
    trazos.current = [...trazos.current, { ...limpio, listo: true }]
    vivo.current.setAttribute('d', '')
    pintar(trazos.current)
  }
  const pintarVivo = () => vivo.current.setAttribute('d', caminoTrazo(actual.current))

  const borrar = () => {
    if (animando.current) return
    trazos.current = []
    pintar([])
    onBorrar?.()
  }

  const listo = () => {
    if (animando.current || !trazos.current.length) return
    const firma = { trazos: trazos.current.map(({ listo: _, ...t }) => t), hora: Date.now() }
    if (prefersReducedMotion()) { onListo(firma); return }
    animando.current = true
    const linea = lineaDeTiempo(firma.trazos)
    const total = duracion(linea)
    const reloj = { ms: 0 }
    const dur = Math.min(1.5, Math.max(0.9, total / 1000 / 1.6))
    gsap.timeline({ onComplete: () => { animando.current = false; onListo(firma) } })
      .to(capa.current, { opacity: 0, duration: 0.18, ease: 'power1.in' })
      .add(() => { pintar([]); gsap.set(capa.current, { opacity: 1 }); gsap.set(punta.current, { opacity: 1 }) })
      .to(reloj, {
        ms: total, duration: dur, ease: 'none',
        onUpdate: () => {
          const parcial = hastaMomento(linea, reloj.ms)
          pintar(parcial)
          const ult = parcial.at(-1)?.puntos.at(-1)
          if (ult) gsap.set(punta.current, { attr: { cx: ult.x, cy: ult.y } })
        },
      })
      .to(punta.current, { opacity: 0, attr: { r: 18 }, duration: 0.35, ease: 'power2.out' })
      .fromTo(capa.current, { scale: 1 }, { scale: 1.015, duration: 0.14, yoyo: true, repeat: 1, transformOrigin: '50% 50%', ease: 'power1.inOut' }, '<')
  }

  return (
    <div ref={scope} className="relative">
      <div className="relative overflow-hidden rounded-[22px] bg-[#f5f0e7] shadow-[inset_0_0_0_1px_rgb(60_45_20/0.08),0_20px_40px_-30px_rgb(11_37_69/0.5)]">
        {/* Hoja tipo papel crema con una línea fina y el nombre impreso debajo (como en Procreate) */}
        <span className="pointer-events-none absolute right-[7%] bottom-[34%] left-[12%] h-[1.5px] rounded-full bg-[#16130f]/80" />
        <p className="pointer-events-none absolute right-[7%] bottom-[18%] max-w-[60%] truncate text-right text-[13px] font-light tracking-[0.28em] text-[#16130f]/80 md:text-[17px]">{pie}</p>
        <svg
          ref={svg}
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          className="relative block aspect-[600/250] w-full cursor-crosshair touch-none select-none"
          onPointerDown={bajar}
          onPointerMove={mover}
          onPointerUp={subir}
          onPointerCancel={subir}
          onContextMenu={(e) => e.preventDefault()}
        >
          <g ref={capa} />
          <path ref={vivo} fill={TINTA} />
          <circle ref={punta} r="7" cx="0" cy="0" fill="#7dd3fc" opacity="0" style={{ filter: 'drop-shadow(0 0 6px #38bdf8)' }} />
        </svg>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button type="button" onClick={borrar} className="h-11 rounded-full px-5 text-[15px] font-bold text-mute active:bg-ink/5">Borrar</button>
        <button type="button" onClick={listo} className={cn('h-11 rounded-full bg-abyss px-6 text-[15px] font-black text-white shadow-[0_10px_22px_-10px_rgb(7_16_28/0.8)] active:scale-[0.97] transition-transform')}>Listo ✓</button>
      </div>
    </div>
  )
}
