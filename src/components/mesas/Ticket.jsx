import { useRef } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { CUENTAS, combo as comboDe, nombreMesa } from '@/lib/mesas/catalogo'
import { pagado } from '@/lib/mesas/calculo'

/** Ticket de caja que se va "imprimiendo" con cada mesa y suma solo. */
export default function Ticket({ lineas, r, fecha, enviado, onEnviar, className }) {
  const scope = useRef(null)
  const pms = lineas.filter((l) => comboDe(l.combo)?.pm)
  const vistas = useRef(null)

  useGSAP(() => {
    const llaves = lineas.map((l) => l.llave)
    const antes = vistas.current
    vistas.current = new Set(llaves)
    if (prefersReducedMotion() || !antes) return
    gsap.fromTo('[data-total]', { scale: 1.06 }, { scale: 1, duration: 0.5, ease: 'expo.out' })
  }, { scope, dependencies: [lineas.map((l) => l.llave).join(), r.cobrado] })

  return (
    <div ref={scope} className={cn('relative', className)}>
      <div className="relative rounded-t-[10px] bg-white px-5 pt-5 pb-6 shadow-[0_30px_60px_-30px_rgb(3_60_110/0.6)] md:px-6">
        <p className="text-center text-[13px] font-black tracking-[0.2em] text-ocean">PREVENTA</p>
        <p className="mt-0.5 text-center text-[12px] font-bold text-slate-400">{fecha} · {r.ocupadas} {r.ocupadas === 1 ? 'mesa' : 'mesas'}</p>

        {/* Cuánto entró a cada cuenta */}
        <div className="mt-4 space-y-1.5 tabular">
          {CUENTAS.map((c) => (
            <div key={c.id} className="flex items-baseline justify-between">
              <span className="text-[15px] font-bold text-slate-600">{c.nombre}</span>
              <b className="text-[20px] font-black tracking-[-0.03em] text-ink">{bs(r.porCuenta[c.id] ?? 0)}</b>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-baseline justify-between border-t border-dotted border-slate-300 pt-2 tabular">
          <span className="text-[13px] font-extrabold text-slate-400">TOTAL</span>
          <b data-total className="inline-block origin-right text-[17px] font-black text-slate-500">{bs(r.cobrado)}</b>
        </div>

        {/* Pachamama: cada mesa, su monto y el 50% a depositar a MAMA */}
        <div className="mt-4 rounded-[16px] bg-sky-50 px-3.5 py-3 tabular">
          <p className="text-[12px] font-black tracking-[0.12em] text-ocean">PACHAMAMA · 50% A MAMA</p>
          {pms.length ? (
            <>
              <div className="mt-2 grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-1 text-[14px]">
                {pms.map((l) => (
                  <div key={l.llave} className="contents">
                    <span className="font-semibold text-slate-600">{nombreMesa(l)}</span>
                    <span className="text-right font-bold text-slate-500">{pagado(l).toLocaleString('es-BO')}</span>
                    <b className="text-right text-ocean">{(pagado(l) / 2).toLocaleString('es-BO')}</b>
                  </div>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto_auto] gap-x-4 border-t border-sky-200 pt-2 text-[15px]">
                <span className="font-extrabold">Total</span>
                <span className="text-right font-bold text-slate-600">{r.pachamama.toLocaleString('es-BO')}</span>
                <b className="text-right font-black text-ocean">{r.mama.toLocaleString('es-BO')}</b>
              </div>
              {r.aMama > 0 && <p className="mt-1.5 text-[13px] font-bold text-ocean">Depositar a MAMA: {bs(r.aMama)}</p>}
              {r.aSunset > 0 && <p className="mt-0.5 text-[13px] font-bold text-ocean">Vuelve a Sunset: {bs(r.aSunset)}</p>}
            </>
          ) : <p className="mt-1 text-[13px] font-semibold text-slate-400">Sin mesas Pachamama</p>}
        </div>

        {/* Saldo final de Pacha */}
        <div className="mt-4 border-t-2 border-dashed border-ink pt-3 text-center">
          <p className="text-[12px] font-black tracking-[0.12em] text-slate-500">SALDO FINAL PACHA SUNSET</p>
          <b className="mt-1 block text-[38px] leading-none font-black tracking-[-0.05em] text-ink tabular">{bs(r.saldoSunset)}</b>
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
