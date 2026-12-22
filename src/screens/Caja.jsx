import { useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { clave as claveFecha, MESES } from '@/lib/fechas'
import { CAMPOS, GRUPOS, calcularCaja, cargarCaja, guardarCaja } from '@/lib/caja/calculo'
import TicketCaja from '@/components/caja/TicketCaja'

/** Parte "Caja de la noche": 5 montos y un ticket que suma solo. */
export default function Caja({ fecha, onCerrar, onEnviado }) {
  const llave = claveFecha(fecha)
  const scope = useRef(null)
  const guardado = useRef(cargarCaja(llave)).current
  const [montos, setMontos] = useState(guardado?.montos ?? {})
  const [enviado, setEnviado] = useState(guardado?.enviado ?? false)
  const [activo, setActivo] = useState(null)
  const r = calcularCaja(montos)
  const fechaTexto = `Sáb ${fecha.getDate()} ${MESES[fecha.getMonth()].slice(0, 3)}`

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-capa]', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out', stagger: 0.08 })
  }, { scope })

  const poner = (id, v) => {
    const sig = { ...montos, [id]: v.replace(/[^\d]/g, '') }
    setMontos(sig); setEnviado(false)
    guardarCaja(llave, { montos: sig, enviado: false })
  }
  const enviar = () => { setEnviado(true); guardarCaja(llave, { montos, enviado: true }); onEnviado?.() }
  const props = { montos, r, fecha: fechaTexto, enviado, onEnviar: enviar }

  return (
    <div ref={scope} className="fixed inset-0 z-[60] flex flex-col bg-[radial-gradient(80%_60%_at_100%_0%,#7dd3fc,transparent_60%),linear-gradient(160deg,#eaf6fd,#cfeafb)] text-ink">
      <div className="mx-auto flex min-h-0 w-full max-w-[1240px] flex-1 flex-col px-3 pt-[max(10px,env(safe-area-inset-top))] md:px-6 md:pt-4">
        <div className="flex shrink-0 items-center justify-between">
          <button type="button" onClick={onCerrar} className="h-11 pr-3 text-[15px] font-bold text-ocean">‹ {fechaTexto}</button>
          <span className="text-[13px] font-black tracking-[0.18em] text-ocean/70">CAJA</span>
        </div>

        <div className="mt-1 grid min-h-0 flex-1 gap-5 md:grid-cols-[minmax(0,1fr)_330px]">
          <div data-capa className="min-h-0 overflow-y-auto rounded-[28px] bg-white px-3 pt-2 pb-40 shadow-[0_40px_70px_-40px_rgb(3_60_110/0.55)] md:rounded-[34px] md:px-5 md:pb-6" data-lenis-prevent>
            {GRUPOS.map((g) => (
              <section key={g.id} className="pt-3">
                <div className="mb-1 flex items-center gap-3 px-2">
                  <b className="text-[13px] font-black tracking-[0.16em] text-ocean uppercase">{g.nombre}</b>
                  <i className="h-px flex-1 bg-slate-200" />
                </div>
                {CAMPOS.filter((c) => c.grupo === g.id).map((c) => {
                  const v = montos[c.id] ?? ''
                  const lleno = Number(v) > 0
                  const act = activo === c.id
                  return (
                    <label key={c.id}
                      className={cn('flex cursor-text items-center gap-3 rounded-[18px] px-3 transition-colors md:gap-5 md:px-4',
                        act ? 'bg-[linear-gradient(90deg,#e0f2fe,#f0f9ff)] py-3 shadow-[inset_0_0_0_2px_#38bdf8]' : 'border-b border-slate-100 py-2.5')}>
                      <span className={cn('w-28 shrink-0 text-[17px] font-black md:w-40 md:text-[20px]', lleno || act ? 'text-ocean' : 'text-slate-400')}>{c.nombre}</span>
                      <span className="ml-auto flex items-baseline gap-1.5">
                        <span className="text-[14px] font-bold text-slate-400">Bs.</span>
                        <input
                          inputMode="numeric"
                          value={act ? v : lleno ? Number(v).toLocaleString('es-BO') : ''}
                          placeholder="—"
                          onFocus={() => setActivo(c.id)}
                          onBlur={() => setActivo(null)}
                          onChange={(e) => poner(c.id, e.target.value)}
                          enterKeyHint="next"
                          aria-label={c.nombre}
                          className="h-12 w-[9.5rem] bg-transparent text-right text-[30px] font-black tracking-[-0.04em] text-ink outline-none placeholder:text-slate-200 tabular md:w-[12rem] md:text-[34px]"
                        />
                      </span>
                    </label>
                  )
                })}
              </section>
            ))}
          </div>

          <TicketCaja className="hidden self-start md:block" {...props} />
        </div>
      </div>

      <TicketCajaCelular {...props} />
    </div>
  )
}

function TicketCajaCelular(props) {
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
      <div data-cinta className="pointer-events-auto invisible"><TicketCaja {...props} /></div>
      <button type="button" onClick={() => setAbierto((v) => !v)}
        className="pointer-events-auto relative mt-2 flex h-14 w-full items-center justify-between rounded-[18px] bg-abyss px-5 text-white shadow-[0_20px_40px_-16px_rgb(7_16_28/0.7)]">
        <span className="text-[13px] font-black tracking-[0.14em] text-sky-soft">{abierto ? 'CERRAR' : 'TICKET'}</span>
        <b className="text-[22px] font-black tracking-[-0.03em] tabular">{bs(props.r.total)}</b>
      </button>
    </div>
  )
}
