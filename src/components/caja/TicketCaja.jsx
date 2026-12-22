import { useRef } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { CAMPOS } from '@/lib/caja/calculo'

/** Ticket de la caja de la noche: cada ingreso, total y a dónde va la plata. */
export default function TicketCaja({ montos, r, fecha, enviado, onEnviar, className }) {
  const scope = useRef(null)
  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-total]', { scale: 1.06 }, { scale: 1, duration: 0.5, ease: 'expo.out' })
  }, { scope, dependencies: [r.total] })

  return (
    <div ref={scope} className={cn('relative drop-shadow-[0_22px_24px_rgb(3_60_110/0.28)]', className)}>
      <div className="ticket-corte relative rounded-t-[10px] bg-white px-5 pt-5 pb-9 md:px-6">
        <p className="text-center text-[13px] font-black tracking-[0.2em] text-ocean">CAJA DE LA NOCHE</p>
        <p className="mt-0.5 text-center text-[12px] font-bold text-slate-400">{fecha}</p>

        <div className="mt-4 space-y-1.5 tabular">
          {CAMPOS.map((c) => (
            <div key={c.id} className="flex items-baseline justify-between">
              <span className="text-[15px] font-bold text-slate-600">{c.nombre}</span>
              <b className="text-[18px] font-black tracking-[-0.03em] text-ink">{bs(Number(montos[c.id]) || 0)}</b>
            </div>
          ))}
        </div>

        <div className="mt-4 border-t-2 border-dashed border-ink pt-3 text-center">
          <p className="text-[12px] font-black tracking-[0.12em] text-slate-500">TOTAL VENTAS</p>
          <b data-total className="mt-1 inline-block text-[38px] leading-none font-black tracking-[-0.05em] text-ink tabular">{bs(r.total)}</b>
        </div>

        {/* A dónde va la plata (hoja "Mov efectivo") */}
        <div className="mt-4 rounded-[16px] bg-sky-50 px-3.5 py-3 tabular">
          <p className="text-[12px] font-black tracking-[0.12em] text-ocean">A DÓNDE VA</p>
          <div className="mt-2 space-y-1 text-[14px]">
            <div className="flex justify-between"><span className="font-semibold text-slate-600">Efectivo a entregar</span><b className="text-ocean">{bs(r.efectivo)}</b></div>
            <div className="flex justify-between"><span className="font-semibold text-slate-600">Tarjetas al banco</span><b className="text-ocean">{bs(r.tarjeta)}</b></div>
            <div className="flex justify-between"><span className="font-semibold text-slate-600">QR a la cuenta</span><b className="text-ocean">{bs(r.qr)}</b></div>
          </div>
        </div>

        <button
          type="button"
          onClick={onEnviar}
          disabled={enviado || !r.cargados}
          className={cn('mt-4 h-14 w-full rounded-[16px] text-[17px] font-black transition-colors',
            enviado ? 'bg-sky-50 text-ocean' : 'bg-sky text-abyss shadow-[0_14px_26px_-14px_rgb(56_189_248/0.9)] disabled:opacity-40')}
        >
          {enviado ? '✓ Enviado' : 'Enviar'}
        </button>
      </div>
    </div>
  )
}
