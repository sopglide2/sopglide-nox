import { useMemo, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { clave as claveFecha, MESES } from '@/lib/fechas'
import { AREAS, CUENTAS, llaveMesa } from '@/lib/mesas/catalogo'
import { calcularMesas, pagado, migrar } from '@/lib/mesas/calculo'
import { cargarMesas, guardarMesas } from '@/lib/mesas/guardado'
import CountUp from '@/components/ui/CountUp'
import MesaPlano from '@/components/mesas/MesaPlano'
import EditarMesa from '@/components/mesas/EditarMesa'

const LEYENDA = [
  ['bg-sky', 'Pagada'],
  ['bg-warn', 'Falta'],
  ['border-2 border-dashed border-warn', 'Después'],
  ['bg-white', 'Comisión'],
]

/** Parte "Preventa de mesas": cada área es un plano; se toca una mesa y se carga su pago. */
export default function Mesas({ fecha, onCerrar, onEnviado }) {
  const llave = claveFecha(fecha)
  const scope = useRef(null)
  const guardado = useMemo(() => cargarMesas(llave), [llave])
  const [mesas, setMesas] = useState(() => migrar(guardado))
  const [enviado, setEnviado] = useState(guardado?.enviado ?? false)
  const [areaId, setAreaId] = useState(AREAS[0].id)
  const [abierta, setAbierta] = useState(null)
  const [recien, setRecien] = useState(null)

  const r = useMemo(() => calcularMesas(mesas), [mesas])
  const area = AREAS.find((a) => a.id === areaId)

  const guardarTodo = (sig, env = false) => { setMesas(sig); setEnviado(env); guardarMesas(llave, { mesas: sig, enviado: env }) }

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-capa]', { yPercent: 5, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.55, ease: 'expo.out' })
  }, { scope })

  // Al cambiar de área las mesas "se acomodan" en el plano
  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-mesa-plano]', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, stagger: { each: 0.025, from: 'start' }, ease: 'back.out(1.6)' })
  }, { scope, dependencies: [areaId] })

  useGSAP(() => {
    if (prefersReducedMotion() || !recien) return
    setRecien(null)
    const el = scope.current.querySelector(`[data-llave="${recien}"] [data-mesa-plano]`)
    if (el) gsap.fromTo(el, { scale: 1.25 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1,0.45)' })
  }, { scope, dependencies: [recien] })

  const abrir = (numero) => {
    const k = llaveMesa(areaId, numero)
    setAbierta(mesas[k] ?? { area: areaId, numero, combo: null, cliente: '', pagos: [], resto: null })
  }
  const guardarMesa = (m) => {
    const k = llaveMesa(m.area, m.numero)
    guardarTodo({ ...mesas, [k]: m })
    setAbierta(null); setRecien(k)
  }
  const liberar = (m) => {
    const sig = { ...mesas }
    delete sig[llaveMesa(m.area, m.numero)]
    guardarTodo(sig); setAbierta(null)
  }
  const enviar = () => { guardarTodo(mesas, true); onEnviado?.() }

  const ocupadasDe = (a) => Array.from({ length: a.mesas }, (_, i) => mesas[llaveMesa(a.id, i + 1)]).filter((m) => pagado(m) > 0).length

  return (
    <div ref={scope} className="fixed inset-0 z-[60] flex flex-col bg-[radial-gradient(120%_60%_at_50%_0%,#174f80,transparent_60%),linear-gradient(180deg,#0b2c4c,#071526_70%)]">
      <div data-capa className="mx-auto flex min-h-0 w-full max-w-[980px] flex-1 flex-col px-4 pt-[max(12px,env(safe-area-inset-top))] md:px-8 md:pt-5">
        <div className="flex shrink-0 items-center justify-between gap-3 text-white">
          <button type="button" onClick={onCerrar} className="h-11 pr-2 text-[15px] font-bold text-white/80">‹ Sáb {fecha.getDate()} {MESES[fecha.getMonth()].slice(0, 3)}</button>
          <button type="button" onClick={enviar} disabled={enviado || !r.ocupadas}
            className={cn('h-11 rounded-[14px] px-5 text-[15px] font-black transition-colors', enviado ? 'bg-white/10 text-sky-soft ring-1 ring-white/15' : 'bg-sky text-abyss disabled:opacity-40')}>
            {enviado ? '✓ Enviado' : 'Enviar'}
          </button>
        </div>

        {/* Cuadre del contador */}
        <div className="mt-1 shrink-0 rounded-[26px] bg-white/[0.06] p-4 ring-1 ring-white/10 md:p-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[12px] font-extrabold tracking-[0.12em] text-sky-soft">COBRADO</p>
              <CountUp value={r.cobrado} prefix="Bs. " className="block text-[34px] leading-none font-black tracking-[-0.05em] text-white md:text-[44px]" />
            </div>
            <p className="pb-1 text-[13px] font-bold text-white/60 tabular">{r.ocupadas} mesas</p>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              ['Por cobrar', r.porCobrar, r.porCobrar > 0 && 'text-warn'],
              ['Comisión', r.comision, null],
              ['50% MAMA', r.mama, 'text-sky-soft'],
            ].map(([t, v, c]) => (
              <div key={t} className="rounded-[16px] bg-abyss/40 px-3 py-2">
                <p className="truncate text-[11px] font-bold text-white/55">{t}</p>
                <p className={cn('text-[16px] font-black text-white tabular md:text-[19px]', c)}>{bs(v)}</p>
              </div>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-semibold text-white/60 tabular">
            {CUENTAS.map((c) => (
              <span key={c.id}>{c.corto} <b className="text-white">{bs(r.porCuenta[c.id] ?? 0)}</b></span>
            ))}
            {r.sinResolver > 0 && <span className="text-warn">{r.sinResolver} sin resolver</span>}
          </div>
        </div>

        {/* Áreas */}
        <div className="-mx-4 mt-3 flex shrink-0 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0" data-lenis-prevent>
          {AREAS.map((a) => {
            const oc = ocupadasDe(a)
            const activa = a.id === areaId
            return (
              <button key={a.id} type="button" onClick={() => setAreaId(a.id)}
                className={cn('flex h-12 shrink-0 items-center gap-2 rounded-full pr-2 pl-4 text-[15px] font-black transition-colors',
                  activa ? 'bg-white text-abyss shadow-[0_10px_24px_-12px_rgb(255_255_255/0.7)]' : 'bg-white/[0.06] text-white/75 ring-1 ring-white/10')}>
                {a.nombre}
                <span className={cn('grid h-8 min-w-8 place-items-center rounded-full px-2 text-[12px] tabular', activa ? 'bg-abyss text-sky-soft' : oc ? 'bg-sky/20 text-sky-soft' : 'bg-white/5 text-white/40')}>
                  {oc}/{a.mesas}
                </span>
              </button>
            )
          })}
        </div>

        {/* Plano */}
        <div className="mt-2 min-h-0 flex-1 overflow-y-auto pb-3" data-lenis-prevent>
          <div className="rounded-[28px] bg-[radial-gradient(90%_70%_at_50%_0%,rgb(56_189_248/0.10),transparent_70%)] p-3 ring-1 ring-white/[0.07] md:p-5">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[12px] font-extrabold tracking-[0.12em] text-white/45 uppercase">{area.nombre}</span>
              <span className="text-[15px] font-black text-sky-soft tabular">{bs(r.porArea[area.id] ?? 0)}</span>
            </div>
            <div key={areaId} className="grid grid-cols-4 gap-x-1 gap-y-2 sm:grid-cols-5 md:grid-cols-7">
              {Array.from({ length: area.mesas }, (_, i) => {
                const n = i + 1
                const k = llaveMesa(area.id, n)
                return (
                  <div key={k} data-llave={k}>
                    <MesaPlano numero={n} mesa={mesas[k]} onClick={() => abrir(n)} />
                  </div>
                )
              })}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1">
            {LEYENDA.map(([c, t]) => (
              <span key={t} className="flex items-center gap-1.5 text-[12px] font-semibold text-white/55">
                <span className={cn('h-2.5 w-2.5 rounded-full', c)} />{t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {abierta && (
        <EditarMesa key={`${abierta.area}-${abierta.numero}`} mesa={abierta} onGuardar={guardarMesa} onLiberar={() => liberar(abierta)} onCerrar={() => setAbierta(null)} />
      )}
    </div>
  )
}
