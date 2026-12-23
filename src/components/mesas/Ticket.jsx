import { useRef } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { CUENTAS, combo as comboDe, nombreMesa } from '@/lib/mesas/catalogo'
import { pagado } from '@/lib/mesas/calculo'

const cuentaDe = (l) => l.cuenta || 'ps'
const GRUPOS = [
  { id: 'ps', cuentas: ['ps'], titulo: 'PACHAMAMA · PACHA', depositar: ['Depositar a MAMA'] },
  { id: 'mama', cuentas: ['mama'], titulo: 'PACHAMAMA · MAMA', depositar: ['Depositar a Pacha'] },
  // Parthium manda una mitad a MAMA y la otra a Pacha.
  { id: 'parthium', cuentas: ['parthium'], titulo: 'PACHAMAMA · PARTHIUM', depositar: ['Depositar a MAMA', 'Depositar a Pacha'] },
]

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
    <div ref={scope} className={cn('relative drop-shadow-[0_22px_24px_rgb(3_60_110/0.28)]', className)}>
      <div className="ticket-corte relative rounded-t-[10px] bg-white px-5 pt-5 pb-9 md:px-6">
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

        {/* Pachamama separada por la cuenta donde entró la plata */}
        {pms.length ? GRUPOS.map((g) => {
          const ls = pms.filter((l) => g.cuentas.includes(cuentaDe(l)))
          if (!ls.length) return null
          const total = ls.reduce((t, l) => t + pagado(l), 0)
          return (
            <div key={g.id} className="mt-4 rounded-[16px] bg-sky-50 px-3.5 py-3 tabular">
              <p className="text-[12px] font-black tracking-[0.12em] text-ocean">{g.titulo}</p>
              <div className="mt-2 grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-1 text-[14px]">
                {ls.map((l) => (
                  <div key={l.llave} className="contents">
                    <span className="font-semibold text-slate-600">{nombreMesa(l)}</span>
                    <span className="text-right font-bold text-slate-500">{pagado(l).toLocaleString('es-BO')}</span>
                    <b className="text-right text-ocean">{(pagado(l) / 2).toLocaleString('es-BO')}</b>
                  </div>
                ))}
              </div>
              {g.depositar.map((d, i) => (
                <div key={d} className={cn('flex items-baseline justify-between', i ? 'mt-1' : 'mt-2 border-t border-sky-200 pt-2')}>
                  <span className="text-[14px] font-extrabold">{d}</span>
                  <b className="text-[17px] font-black text-ocean">{bs(total / 2)}</b>
                </div>
              ))}
            </div>
          )
        }) : (
          <div className="mt-4 rounded-[16px] bg-sky-50 px-3.5 py-3 text-[13px] font-semibold text-slate-400">Sin mesas Pachamama</div>
        )}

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
    </div>
  )
}
