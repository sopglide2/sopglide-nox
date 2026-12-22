import { useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { CUENTAS, COMBOS, nombreMesa } from '@/lib/mesas/catalogo'
import { pagado, precio, diferencia, estado } from '@/lib/mesas/calculo'

const campo = 'h-12 w-full rounded-[14px] bg-white/10 px-4 text-[17px] font-bold text-white ring-1 ring-white/15 placeholder:text-white/35 focus:ring-sky'
const ROTULO = 'text-[12px] font-extrabold tracking-[0.1em] text-sky-soft/70'

/** Hoja de una mesa: combo, pagos (uno o varios), nombre y qué pasa si falta. */
export default function EditarMesa({ mesa, onGuardar, onLiberar, onCerrar }) {
  const scope = useRef(null)
  const [m, setM] = useState(() => ({ ...mesa, pagos: mesa.pagos?.length ? mesa.pagos : [{ monto: '', cuenta: 'ps' }] }))
  const existe = mesa.pagos?.some((p) => Number(p.monto))
  const p = precio(m)
  const pag = pagado(m)
  const falta = diferencia(m)
  const e = estado(m)

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-hoja]', { yPercent: 100 }, { yPercent: 0, duration: 0.55, ease: 'expo.out' })
    gsap.fromTo('[data-velo]', { opacity: 0 }, { opacity: 1, duration: 0.3 })
  }, { scope })

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.to('[data-barra]', { scaleX: p ? Math.min(1, pag / p) : 0, duration: 0.6, ease: 'expo.out' })
  }, { scope, dependencies: [pag, p] })

  const elegirCombo = (c) => setM((x) => {
    const pagos = x.pagos.length === 1 && !x.pagos[0].monto ? [{ ...x.pagos[0], monto: c.precio }] : x.pagos
    return { ...x, combo: c.id, pagos }
  })
  const cambiarPago = (i, k, v) => setM((x) => ({ ...x, pagos: x.pagos.map((q, j) => (j === i ? { ...q, [k]: v } : q)) }))
  const otroPago = () => setM((x) => ({ ...x, pagos: [...x.pagos, { monto: falta || '', cuenta: 'ps' }] }))
  const quitarPago = (i) => setM((x) => ({ ...x, pagos: x.pagos.filter((_, j) => j !== i) }))
  const guardar = () => onGuardar({ ...m, pagos: m.pagos.filter((q) => Number(q.monto) > 0).map((q) => ({ ...q, monto: Number(q.monto) })), resto: falta ? m.resto : null })

  return (
    <div ref={scope} className="fixed inset-0 z-[70] flex items-end justify-center md:items-center">
      <button type="button" aria-label="Cerrar" data-velo onClick={onCerrar} className="absolute inset-0 bg-abyss/75" />
      <div data-hoja data-lenis-prevent className="relative max-h-[94dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[30px] bg-[linear-gradient(170deg,#154a78,#0b2a4a_55%,#08192d)] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-white ring-1 ring-white/10 md:rounded-[30px]">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[34px] leading-none font-black tracking-[-0.04em]">{nombreMesa(m)}</p>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="-mt-2 -mr-2 grid h-11 w-11 place-items-center rounded-full text-[22px] text-white/70">×</button>
        </div>

        <p className={cn(ROTULO, 'mt-4')}>COMBO</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {COMBOS.map((c) => (
            <button key={c.id} type="button" onClick={() => elegirCombo(c)}
              className={cn('flex min-h-[52px] flex-col items-start justify-center rounded-[14px] px-3 py-1.5 text-left ring-1 transition-colors',
                m.combo === c.id ? 'bg-sky text-abyss ring-sky' : 'bg-white/[0.05] text-white ring-white/12')}>
              <span className="text-[13px] leading-tight font-bold">{c.nombre}</span>
              <span className={cn('text-[12px] font-semibold tabular', m.combo === c.id ? 'text-abyss/70' : 'text-white/50')}>{c.precio.toLocaleString('es-BO')}</span>
            </button>
          ))}
        </div>

        <p className={cn(ROTULO, 'mt-5')}>PAGOS</p>
        <div className="mt-2 space-y-2">
          {m.pagos.map((q, i) => (
            <div key={i} className="rounded-[18px] bg-white/[0.05] p-2 ring-1 ring-white/10">
              <div className="flex items-center gap-2">
                <span className="pl-2 text-[16px] font-bold text-white/50">Bs.</span>
                <input inputMode="decimal" placeholder="0" value={q.monto}
                  onChange={(ev) => cambiarPago(i, 'monto', ev.target.value.replace(/[^\d.]/g, ''))}
                  className="h-12 min-w-0 flex-1 bg-transparent text-[26px] font-black tracking-[-0.03em] text-white tabular placeholder:text-white/25" />
                {m.pagos.length > 1 && (
                  <button type="button" onClick={() => quitarPago(i)} aria-label="Quitar pago" className="grid h-11 w-11 place-items-center rounded-full text-[20px] text-white/50">×</button>
                )}
              </div>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                {CUENTAS.map((c) => (
                  <button key={c.id} type="button" onClick={() => cambiarPago(i, 'cuenta', c.id)}
                    className={cn('h-11 rounded-[12px] text-[14px] font-bold', q.cuenta === c.id ? 'bg-white text-abyss' : 'bg-white/[0.06] text-white/70')}>
                    {c.corto}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button type="button" onClick={otroPago} className="h-11 w-full rounded-[14px] border border-dashed border-white/20 text-[15px] font-bold text-sky-soft">+ Otro pago</button>
        </div>

        {p != null && (
          <div className="mt-4">
            <div className="flex items-end justify-between text-[14px] font-bold tabular">
              <span>{bs(pag)} <span className="text-white/45">de {bs(p)}</span></span>
              {falta > 0 ? <span className="text-warn">Falta {bs(falta)}</span> : pag > 0 && <span className="text-sky-soft">Completo ✓</span>}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
              <div data-barra className={cn('h-full origin-left rounded-full', falta > 0 ? 'bg-warn' : 'bg-sky')} style={{ transform: `scaleX(${p ? Math.min(1, pag / p) : 0})` }} />
            </div>
            {falta > 0 && pag > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[['despues', 'Paga después'], ['comision', 'Comisión']].map(([id, t]) => (
                  <button key={id} type="button" onClick={() => setM((x) => ({ ...x, resto: id }))}
                    className={cn('h-12 rounded-[14px] text-[15px] font-black ring-1', m.resto === id ? 'bg-warn text-abyss ring-warn' : 'bg-warn/10 text-warn ring-warn/40')}>
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <p className={cn(ROTULO, 'mt-5')}>A NOMBRE DE</p>
        <input placeholder="Nombre" value={m.cliente ?? ''} onChange={(ev) => setM((x) => ({ ...x, cliente: ev.target.value }))} className={cn(campo, 'mt-2')} />

        <div className="mt-5 grid grid-cols-[auto_1fr] gap-2">
          {existe ? (
            <button type="button" onClick={onLiberar} className="h-14 rounded-[18px] bg-white/5 px-5 text-[16px] font-bold text-white/75 ring-1 ring-white/15">Liberar</button>
          ) : <span />}
          <button type="button" onClick={guardar} disabled={e === 'libre'}
            className="h-14 rounded-[18px] bg-sky text-[18px] font-black text-abyss shadow-[0_16px_30px_-14px_rgb(56_189_248/0.9)] disabled:opacity-40">
            Guardar
          </button>
        </div>
      </div>
    </div>
  )
}
