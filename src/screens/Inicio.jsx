import { useMemo, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { bs } from '@/lib/formato'
import { sabadosAlrededor, clave, diasHasta } from '@/lib/fechas'
import { NOCHES_EJEMPLO } from '@/data/ejemplo'
import { PARTES } from '@/data/partes'
import PachaLogo, { SopglideNox } from '@/components/ui/Logo'
import NocheCard from '@/components/inicio/NocheCard'
import Noche from '@/screens/Noche'

function tipoDe(noche, dias) {
  if (noche?.cerrada) return 'cerrada'
  if (noche) return 'pendiente'
  return dias >= 0 ? 'proxima' : 'vacia'
}

/** Inicio: una sola pantalla, sin scroll. Los sábados van en un carrusel. */
export default function Inicio() {
  const hoy = useMemo(() => new Date(), [])
  const [abierta, setAbierta] = useState(null) // { fecha, noche, fondo, el }
  const scope = useRef(null)
  const pista = useRef(null)

  const sabados = useMemo(() => {
    let cerradas = 0
    return sabadosAlrededor(hoy, 2, 2).map((fecha) => {
      const noche = NOCHES_EJEMPLO[clave(fecha)]
      const dias = diasHasta(fecha, hoy)
      const tipo = tipoDe(noche, dias)
      const fondo = tipo === 'cerrada' ? (cerradas++ % 2 ? 'oceano' : 'abismo') : 'pendiente'
      return { fecha, noche, dias, tipo, fondo }
    })
  }, [hoy])

  // Sábado en el centro al abrir: el que falta cerrar, si no el próximo.
  const foco = useMemo(() => {
    const i = sabados.findIndex((s) => s.tipo === 'pendiente')
    return i >= 0 ? i : Math.max(0, sabados.findIndex((s) => s.dias >= 0))
  }, [sabados])

  const resumen = useMemo(() => {
    const delMes = sabados.filter((s) => s.fecha.getMonth() === hoy.getMonth() && s.fecha.getFullYear() === hoy.getFullYear())
    const cerradas = delMes.filter((s) => s.tipo === 'cerrada')
    const pendiente = sabados.find((s) => s.tipo === 'pendiente')
    const faltan = pendiente
      ? PARTES.filter((p) => !pendiente.noche.enviadas.includes(p.id)).map((p) => ({ parte: p.nombre, quien: pendiente.noche.partes[p.id] }))
      : []
    return {
      total: cerradas.reduce((a, s) => a + s.noche.resultado, 0),
      mama: cerradas.reduce((a, s) => a + (s.noche.mama ?? 0), 0),
      faltan,
    }
  }, [sabados, hoy])

  useGSAP(() => {
    const track = pista.current
    const slides = gsap.utils.toArray('[data-slide]', track)

    // Centrar el sábado foco sin animación.
    const centrar = (el) => el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2
    track.scrollLeft = centrar(slides[foco])

    // Con mouse: la rueda mueve el carrusel de lado.
    const rueda = (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { track.scrollLeft += e.deltaY; e.preventDefault() }
    }
    track.addEventListener('wheel', rueda, { passive: false })

    if (prefersReducedMotion()) return () => track.removeEventListener('wheel', rueda)

    // Efecto carrusel: la del centro grande, las de los lados más chicas.
    let raf = 0
    const pintar = () => {
      raf = 0
      const mitad = track.scrollLeft + track.clientWidth / 2
      for (const el of slides) {
        const d = (el.offsetLeft + el.offsetWidth / 2 - mitad) / el.offsetWidth
        const a = Math.min(Math.abs(d), 1.6)
        gsap.set(el, { scale: 1 - Math.min(a, 1) * 0.1, opacity: 1 - a * 0.28, rotateY: gsap.utils.clamp(-14, 14, -d * 10) })
      }
    }
    const alMover = () => { if (!raf) raf = requestAnimationFrame(pintar) }
    track.addEventListener('scroll', alMover, { passive: true })
    window.addEventListener('resize', alMover)
    pintar()

    gsap.timeline()
      .from('[data-hd]', { y: -16, opacity: 0, duration: 0.6, stagger: 0.06 })
      .from('[data-card]', { x: 80, opacity: 0, duration: 1, stagger: 0.05, ease: 'expo.out' }, 0.05)
      .from('[data-num]', { yPercent: 35, opacity: 0, duration: 0.9, stagger: 0.05, ease: 'expo.out' }, 0.15)
      .from('[data-mini]', { y: 20, opacity: 0, duration: 0.6, stagger: 0.07 }, 0.4)

    return () => {
      cancelAnimationFrame(raf)
      track.removeEventListener('scroll', alMover)
      track.removeEventListener('wheel', rueda)
      window.removeEventListener('resize', alMover)
    }
  }, { scope, dependencies: [sabados, foco] })

  return (
    <div ref={scope} className="relative flex h-dvh flex-col overflow-hidden pt-[max(14px,env(safe-area-inset-top))] pb-[max(14px,env(safe-area-inset-bottom))] md:pt-5 md:pb-6">
      <div aria-hidden className="fondo-banda" />
      <header data-hd className="relative mx-auto flex w-full max-w-[1240px] shrink-0 items-center justify-between gap-3 px-4 md:px-8">
        <PachaLogo />
        <SopglideNox />
      </header>

      <div
        ref={pista}
        data-lenis-prevent
        className="relative mt-3 flex min-h-0 flex-1 snap-x snap-mandatory items-stretch gap-3 overflow-x-auto overflow-y-hidden px-[calc(50%-var(--ancho)/2)] py-3 [perspective:1200px] [scrollbar-width:none] md:mt-4 md:gap-5 [&::-webkit-scrollbar]:hidden"
        style={{ '--ancho': 'min(64vw, 300px)' }}
      >
        {sabados.map((s) => (
          <div key={clave(s.fecha)} data-slide className="w-[var(--ancho)] shrink-0 snap-center will-change-transform">
            <NocheCard {...s} onAbrir={(el) => s.noche && setAbierta({ ...s, el })} />
          </div>
        ))}
      </div>

      <div className="relative mx-auto mt-2 grid w-full max-w-[1240px] shrink-0 grid-cols-3 gap-2 px-4 md:mt-4 md:grid-cols-[1.3fr_1fr_1fr] md:gap-[18px] md:px-8">
        <div data-mini className="vidrio min-w-0 rounded-[18px] px-3 py-2.5 md:rounded-[24px] md:px-5 md:py-4">
          <p className="text-[10px] font-bold tracking-[0.06em] text-mute uppercase md:text-[12px]">Falta<span className="hidden md:inline"> enviar</span></p>
          <p className="mt-0.5 truncate text-[14px] font-black tracking-[-0.02em] md:mt-1 md:text-[24px] md:tracking-[-0.03em]">
            {resumen.faltan.length
              ? resumen.faltan.map((f) => (
                  <span key={f.parte}><span className="hidden md:inline">{f.quien} · </span><span className="text-ocean">{f.parte}</span></span>
                ))
              : <span className="text-ok">Todo al día</span>}
          </p>
        </div>
        <div data-mini className="min-w-0 rounded-[18px] bg-abyss px-3 py-2.5 text-white ring-1 ring-white/10 shadow-[0_18px_40px_-24px_rgb(7_16_28/0.8)] md:rounded-[24px] md:px-5 md:py-4">
          <p className="truncate text-[10px] font-bold tracking-[0.06em] text-sky-soft/70 uppercase md:text-[12px]">Mes<span className="hidden md:inline"> hasta hoy</span></p>
          <p className="mt-0.5 truncate text-[14px] font-black tracking-[-0.02em] tabular md:mt-1 md:text-[24px] md:tracking-[-0.03em]"><span className="md:hidden">{bs(Math.round(resumen.total))}</span><span className="hidden md:inline">{bs(resumen.total)}</span></p>
        </div>
        <div data-mini className="vidrio min-w-0 rounded-[18px] px-3 py-2.5 md:rounded-[24px] md:px-5 md:py-4">
          <p className="truncate text-[10px] font-bold tracking-[0.06em] text-mute uppercase md:text-[12px]">MAMA<span className="hidden md:inline"> este mes</span></p>
          <p className="mt-0.5 truncate text-[14px] font-black tracking-[-0.02em] tabular md:mt-1 md:text-[24px] md:tracking-[-0.03em]">{bs(resumen.mama)}</p>
        </div>
      </div>

      {abierta && <Noche {...abierta} onCerrar={() => setAbierta(null)} />}
    </div>
  )
}
