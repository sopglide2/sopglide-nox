import { useMemo, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { MESES, sabadosDelMes, clave, diasHasta, moverMes } from '@/lib/fechas'
import { NOCHES_EJEMPLO } from '@/data/ejemplo'
import { PARTES } from '@/data/partes'
import Logo, { PachaTexto } from '@/components/ui/Logo'
import NocheCard from '@/components/inicio/NocheCard'
import Noche from '@/screens/Noche'

function tipoDe(noche, dias) {
  if (noche?.cerrada) return 'cerrada'
  if (noche) return 'pendiente'
  return dias >= 0 ? 'proxima' : 'vacia'
}

function BotonNav({ children, onClick, label, className }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn('vidrio grid h-11 min-w-11 place-items-center rounded-[14px] px-3 text-[15px] font-bold active:scale-95', className)}
    >
      {children}
    </button>
  )
}

export default function Inicio() {
  const hoy = useMemo(() => new Date(), [])
  const [vista, setVista] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() })
  const [abierta, setAbierta] = useState(null) // { fecha, noche, fondo, el }
  const scope = useRef(null)

  const sabados = useMemo(() => {
    let cerradas = 0
    return sabadosDelMes(vista.anio, vista.mes).map((fecha) => {
      const noche = NOCHES_EJEMPLO[clave(fecha)]
      const dias = diasHasta(fecha, hoy)
      const tipo = tipoDe(noche, dias)
      const fondo = tipo === 'cerrada' ? (cerradas++ % 2 ? 'oceano' : 'abismo') : 'pendiente'
      return { fecha, noche, dias, tipo, fondo }
    })
  }, [vista, hoy])

  const resumen = useMemo(() => {
    const cerradas = sabados.filter((s) => s.tipo === 'cerrada')
    const pendiente = sabados.find((s) => s.tipo === 'pendiente')
    const faltan = pendiente
      ? PARTES.filter((p) => !pendiente.noche.enviadas.includes(p.id)).map((p) => ({ parte: p.nombre, quien: pendiente.noche.partes[p.id] }))
      : []
    return {
      total: cerradas.reduce((a, s) => a + s.noche.resultado, 0),
      mama: cerradas.reduce((a, s) => a + (s.noche.mama ?? 0), 0),
      faltan,
    }
  }, [sabados])

  useGSAP(() => {
    if (prefersReducedMotion()) return
    const tl = gsap.timeline()
    tl.from('[data-hd]', { y: 18, opacity: 0, duration: 0.6, stagger: 0.06 })
      .from('[data-card]', { y: 50, opacity: 0, scale: 0.96, duration: 0.9, stagger: 0.08, ease: 'expo.out' }, 0.1)
      .from('[data-num]', { yPercent: 35, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out' }, 0.2)
      .from('[data-mini]', { y: 20, opacity: 0, duration: 0.6, stagger: 0.07 }, 0.45)
  }, { scope, dependencies: [vista.anio, vista.mes] })

  const irA = (paso) => setVista((v) => (paso === 0 ? { anio: hoy.getFullYear(), mes: hoy.getMonth() } : moverMes(v, paso)))

  return (
    <div ref={scope} className="mx-auto max-w-[1240px] px-4 pt-[max(16px,env(safe-area-inset-top))] pb-10 md:px-8 md:pt-6">
      <header data-hd className="flex items-center justify-between gap-3">
        <Logo />
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full bg-ink/5 px-3 py-1.5 text-[12px] font-bold text-mute md:inline">Datos de ejemplo</span>
          <span className="grid h-11 place-items-center rounded-full bg-abyss px-4 shadow-[0_10px_24px_-14px_rgb(7_16_28/0.9)]">
            <PachaTexto className="h-[22px]" />
          </span>
        </div>
      </header>

      <div className="mt-7 flex flex-wrap items-end justify-between gap-4 md:mt-9">
        <div data-hd className="min-w-0">
          <h1 className="text-[44px] leading-[0.95] font-black tracking-[-0.05em] capitalize md:text-[68px]">
            {MESES[vista.mes]}{' '}
            <span className="bg-[linear-gradient(90deg,#0369a1,#38bdf8_60%,#7dd3fc)] bg-clip-text text-transparent">{vista.anio}</span>
          </h1>
          <p className="mt-2 text-[15px] font-semibold text-mute">Toca un sábado</p>
        </div>
        <div data-hd className="flex gap-2">
          <BotonNav label="Mes anterior" onClick={() => irA(-1)}>‹</BotonNav>
          <BotonNav label="Este mes" onClick={() => irA(0)}>Hoy</BotonNav>
          <BotonNav label="Mes siguiente" onClick={() => irA(1)}>›</BotonNav>
        </div>
      </div>

      <div
        className="mt-6 grid grid-cols-2 gap-3 md:mt-8 md:grid-cols-[repeat(var(--n),minmax(0,1fr))] md:gap-[18px]"
        style={{ '--n': sabados.length }}
      >
        {sabados.map((s) => (
          <NocheCard
            key={clave(s.fecha)}
            {...s}
            onAbrir={(el) => s.noche && setAbierta({ ...s, el })}
          />
        ))}
      </div>

      <div className="mt-3 grid gap-3 md:mt-[18px] md:grid-cols-[1.3fr_1fr_1fr] md:gap-[18px]">
        <div data-mini className="vidrio rounded-[24px] px-5 py-4">
          <p className="text-[12px] font-bold tracking-[0.06em] text-mute uppercase">Falta enviar</p>
          <p className="mt-1 truncate text-[24px] font-black tracking-[-0.03em]">
            {resumen.faltan.length
              ? resumen.faltan.map((f) => (
                  <span key={f.parte}>{f.quien} · <span className="text-ocean">{f.parte}</span></span>
                ))
              : <span className="text-ok">Todo al día</span>}
          </p>
        </div>
        <div data-mini className="rounded-[24px] bg-abyss px-5 py-4 text-white shadow-[0_18px_40px_-24px_rgb(7_16_28/0.8)]">
          <p className="text-[12px] font-bold tracking-[0.06em] text-sky-soft/70 uppercase">Mes hasta hoy</p>
          <p className="mt-1 text-[24px] font-black tracking-[-0.03em] tabular">{bs(resumen.total)}</p>
        </div>
        <div data-mini className="vidrio rounded-[24px] px-5 py-4">
          <p className="text-[12px] font-bold tracking-[0.06em] text-mute uppercase">A MAMA este mes</p>
          <p className="mt-1 text-[24px] font-black tracking-[-0.03em] tabular">{bs(resumen.mama)}</p>
        </div>
      </div>

      {abierta && <Noche {...abierta} onCerrar={() => setAbierta(null)} />}
    </div>
  )
}
