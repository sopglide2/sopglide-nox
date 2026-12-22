import { useRef } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { CUENTAS, combo as comboDe, nombreMesa } from '@/lib/mesas/catalogo'
import { pagado } from '@/lib/mesas/calculo'

/** Ticket de caja que se va "imprimiendo" con cada mesa y suma solo. */
export default function Ticket({ lineas, r, fecha, enviado, onEnviar, className }) {
  const scope = useRef(null)
  const vistas = useRef(null)

  useGSAP(() => {
    const llaves = lineas.map((l) => l.llave)
    const antes = vistas.current
    vistas.current = new Set(llaves)
    if (prefersReducedMotion() || !antes) return
    llaves.filter((k) => !antes.has(k)).forEach((k) => {
      const el = scope.current.querySelector(`[data-linea="${k}"]`)
      if (el) gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)', y: -8 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.45, ease: 'power2.out' })
    })
    gsap.fromTo('[data-total]', { scale: 1.06 }, { scale: 1, duration: 0.5, ease: 'expo.out' })
  }, { scope, dependencies: [lineas.map((l) => l.llave).join(), r.cobrado] })

  return (
    <div ref={scope} className={cn('relative', className)}>
      <div className="relative rounded-t-[10px] bg-white px-5 pt-5 pb-6 shadow-[0_30px_60px_-30px_rgb(3_60_110/0.6)] md:px-6">
        <p className="text-center text-[13px] font-black tracking-[0.2em] text-ocean">PREVENTA</p>
        <p className="mt-0.5 text-center text-[12px] font-bold text-slate-400">{fecha} · {r.ocupadas} {r.ocupadas === 1 ? 'mesa' : 'mesas'}</p>

        <div className="mt-3 max-h-[30dvh] overflow-y-auto md:max-h-[36dvh]" data-lenis-prevent>
          {!lineas.length && <p className="py-6 text-center text-[14px] font-semibold text-slate-300">Escribe un monto</p>}
          {lineas.map((l) => (
            <div key={l.llave} data-linea={l.llave} className="flex justify-between gap-3 border-b border-dotted border-slate-200 py-1.5 text-[14px]">
              <span className="truncate font-semibold text-slate-500">
                {nombreMesa(l)}{comboDe(l.combo)?.pm && <b className="ml-1 text-ocean">· PM</b>}
              </span>
              <b className="text-ink tabular">{pagado(l).toLocaleString('es-BO')}</b>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-baseline justify-between border-t-2 border-dashed border-ink pt-3">
          <span className="text-[14px] font-extrabold">TOTAL</span>
          <b data-total className="inline-block origin-right text-[32px] font-black tracking-[-0.04em] text-ink tabular md:text-[34px]">{bs(r.cobrado)}</b>
        </div>
        <div className="mt-1 flex justify-between text-[14px] font-bold text-ocean tabular">
          <span>50% Pachamama → MAMA</span><span>{bs(r.mama)}</span>
        </div>

        <div className="mt-4 space-y-1 rounded-[16px] bg-abyss px-4 py-3 text-[14px] font-bold text-white tabular">
          {CUENTAS.map((c) => (
            <div key={c.id} className="flex justify-between"><span>{c.nombre}</span><b className="text-sky-soft">{bs(r.porCuenta[c.id] ?? 0)}</b></div>
          ))}
        </div>

        <button
          type="button"
          onClick={onEnviar}
          disabled={enviado || !r.ocupadas}
          className={cn('mt-4 h-14 w-full rounded-[16px] text-[17px] font-black transition-colors',
            enviado ? 'bg-sky-50 text-ocean' : 'bg-sky text-abyss shadow-[0_14px_26px_-14px_rgb(56_189_248/0.9)] disabled:opacity-40')}
        >
          {enviado ? '✓ Enviado' : 'Enviar'}
        </button>
      </div>
      {/* Borde cortado del ticket */}
      <div className="h-3.5 bg-[linear-gradient(-45deg,transparent_10px,#fff_0)_0_0/20px_14px,linear-gradient(45deg,transparent_10px,#fff_0)_0_0/20px_14px]" />
    </div>
  )
}
