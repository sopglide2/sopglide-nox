import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { clave as claveFecha, MESES } from '@/lib/fechas'
import { AREAS, llaveMesa } from '@/lib/mesas/catalogo'
import { calcularMesas, pagado, migrar } from '@/lib/mesas/calculo'
import { cargarMesas, guardarMesas } from '@/lib/mesas/guardado'
import FilaMesa from '@/components/mesas/FilaMesa'
import Ticket from '@/components/mesas/Ticket'

/** Parte "Preventa de mesas": libro con todas las mesas y un ticket que suma solo. */
export default function Mesas({ fecha, onCerrar, onEnviado }) {
  const llave = claveFecha(fecha)
  const scope = useRef(null)
  const libro = useRef(null)
  const guardado = useMemo(() => cargarMesas(llave), [llave])
  const [mesas, setMesas] = useState(() => migrar(guardado))
  const [enviado, setEnviado] = useState(guardado?.enviado ?? false)
  const [activa, setActiva] = useState(null)
  const [areaVista, setAreaVista] = useState('todas')

  const r = useMemo(() => calcularMesas(mesas), [mesas])
  const orden = useMemo(() => Object.fromEntries(AREAS.map((a, i) => [a.id, i])), [])
  const lineas = useMemo(
    () => Object.entries(mesas)
      .filter(([, m]) => pagado(m) > 0)
      .map(([k, m]) => ({ ...m, llave: k }))
      .sort((a, b) => orden[a.area] - orden[b.area] || a.numero - b.numero),
    [mesas, orden],
  )
  const fechaTexto = `Sáb ${fecha.getDate()} ${MESES[fecha.getMonth()].slice(0, 3)}`

  // Tocar fuera de la mesa abierta la cierra
  useEffect(() => {
    if (!activa) return
    const fuera = (e) => { if (e.target.closest?.(`[data-fila="${activa}"]`)) return
      if (document.activeElement?.closest?.('[data-fila]')) document.activeElement.blur()
      setActiva(null)
    }
    document.addEventListener('pointerdown', fuera)
    return () => document.removeEventListener('pointerdown', fuera)
  }, [activa])

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-capa]', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out', stagger: 0.08 })
  }, { scope })

  const cambiar = (areaId, numero, cambios) => {
    const k = llaveMesa(areaId, numero)
    setMesas((prev) => {
      const actual = prev[k] ?? { area: areaId, numero, monto: '', combo: null, cliente: '', cuenta: 'ps' }
      const { pagos, ...resto } = actual // las filas nuevas guardan un solo pago
      const sig = { ...prev, [k]: { ...resto, ...(pagos && !('monto' in cambios) ? { monto: String(pagos.reduce((s, p) => s + Number(p.monto || 0), 0)), cuenta: pagos[0]?.cuenta } : {}), ...cambios } }
      guardarMesas(llave, { mesas: sig, enviado: false })
      return sig
    })
    setEnviado(false)
  }

  const irA = (id) => {
    setAreaVista(id)
    const caja = libro.current
    const destino = id === 'todas' ? 0 : caja.querySelector(`[data-area="${id}"]`)?.offsetTop - 8
    caja.scrollTo({ top: destino, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  const enviar = () => { setEnviado(true); guardarMesas(llave, { mesas, enviado: true }); onEnviado?.() }

  return (
    <div ref={scope} className="fixed inset-0 z-[60] flex flex-col bg-[radial-gradient(80%_60%_at_100%_0%,#7dd3fc,transparent_60%),linear-gradient(160deg,#eaf6fd,#cfeafb)] text-ink">
      <div className="mx-auto flex min-h-0 w-full max-w-[1240px] flex-1 flex-col px-3 pt-[max(10px,env(safe-area-inset-top))] md:px-6 md:pt-4">
        <div className="flex shrink-0 items-center justify-between">
          <button type="button" onClick={onCerrar} className="h-11 pr-3 text-[15px] font-bold text-ocean">‹ {fechaTexto}</button>
          <span className="text-[13px] font-black tracking-[0.18em] text-ocean/70">MESAS</span>
        </div>

        <div className="mt-1 grid min-h-0 flex-1 gap-5 md:grid-cols-[minmax(0,1fr)_330px]">
          {/* Libro */}
          <div data-capa className="flex min-h-0 flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_40px_70px_-40px_rgb(3_60_110/0.55)] md:rounded-[34px]">
            <div className="flex shrink-0 gap-1.5 overflow-x-auto px-3 pt-3 pb-2 [scrollbar-width:none] md:px-5 md:pt-5" data-lenis-prevent>
              {[{ id: 'todas', nombre: 'Todas' }, ...AREAS].map((a) => (
                <button key={a.id} type="button" onClick={() => irA(a.id)}
                  className={cn('h-11 shrink-0 rounded-full px-4 text-[14px] font-extrabold transition-colors',
                    areaVista === a.id ? 'bg-abyss text-white' : 'bg-sky-50 text-ocean')}>
                  {a.nombre}
                </button>
              ))}
            </div>

            <div ref={libro} className="relative min-h-0 flex-1 overflow-y-auto px-2 pb-40 md:px-4 md:pb-8" data-lenis-prevent>
              {AREAS.map((a) => (
                <section key={a.id} data-area={a.id} className="pt-3">
                  <div className="mb-1 flex items-center gap-3 px-2">
                    <b className="text-[13px] font-black tracking-[0.16em] text-ocean uppercase">{a.nombre}</b>
                    <i className="h-px flex-1 bg-slate-200" />
                    <span className="text-[13px] font-bold text-slate-400 tabular">{bs(r.porArea[a.id] ?? 0)}</span>
                  </div>
                  {Array.from({ length: a.mesas }, (_, i) => {
                    const n = i + 1
                    const k = llaveMesa(a.id, n)
                    return (
                      <FilaMesa key={k} numero={n} mesa={mesas[k]} activa={activa === k}
                        llave={k} onActivar={() => setActiva(k)} onCerrar={() => { document.activeElement?.blur(); setActiva(null) }} onCambiar={(c) => cambiar(a.id, n, c)} />
                    )
                  })}
                </section>
              ))}
            </div>
          </div>

          {/* Ticket: al lado en iPad */}
          <Ticket className="hidden self-start md:block" lineas={lineas} r={r} fecha={fechaTexto} enviado={enviado} onEnviar={enviar} />
        </div>
      </div>

      {/* Celular: el ticket asoma abajo con el total */}
      <TicketCelular lineas={lineas} r={r} fecha={fechaTexto} enviado={enviado} onEnviar={enviar} />
    </div>
  )
}

function TicketCelular(props) {
  const [abierto, setAbierto] = useState(false)
  const scope = useRef(null)
  const primera = useRef(true)
  useGSAP(() => {
    const y = abierto ? 0 : 110
    if (primera.current || prefersReducedMotion()) { primera.current = false; gsap.set('[data-cinta]', { yPercent: y, autoAlpha: abierto ? 1 : 0 }); return }
    gsap.to('[data-cinta]', { yPercent: y, autoAlpha: 1, duration: 0.55, ease: 'expo.out', onComplete: () => !abierto && gsap.set('[data-cinta]', { autoAlpha: 0 }) })
  }, { scope, dependencies: [abierto] })
  return (
    <div ref={scope} className="pointer-events-none fixed inset-x-0 bottom-0 z-[61] px-3 pb-[max(10px,env(safe-area-inset-bottom))] md:hidden">
      <div data-cinta className="pointer-events-auto invisible">
        <Ticket {...props} />
      </div>
      <button type="button" onClick={() => setAbierto((v) => !v)}
        className="pointer-events-auto relative mt-2 flex h-14 w-full items-center justify-between rounded-[18px] bg-abyss px-5 text-white shadow-[0_20px_40px_-16px_rgb(7_16_28/0.7)]">
        <span className="text-[13px] font-black tracking-[0.14em] text-sky-soft">{abierto ? 'CERRAR' : 'TICKET'}</span>
        <b className="text-[22px] font-black tracking-[-0.03em] tabular">{bs(props.r.cobrado)}</b>
      </button>
    </div>
  )
}
