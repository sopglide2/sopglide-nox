import { useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { AREAS, CUENTAS, COMBOS } from '@/lib/mesas/catalogo'
import { faltan } from '@/lib/mesas/voz'

const campo = 'h-12 w-full rounded-[14px] bg-white/10 px-4 text-[17px] font-bold text-white ring-1 ring-white/15 placeholder:text-white/35 focus:ring-sky'

/** Hoja para corregir una mesa. */
export default function EditarMesa({ mesa, onGuardar, onBorrar, onCerrar }) {
  const scope = useRef(null)
  const [m, setM] = useState({ ...mesa, cuenta: mesa.cuenta || 'ps' })
  const falta = faltan(m)
  const cambiar = (k, v) => setM((x) => ({ ...x, [k]: v }))

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.from('[data-hoja]', { yPercent: 100, duration: 0.5, ease: 'expo.out' })
    gsap.from('[data-velo]', { opacity: 0, duration: 0.3 })
  }, { scope })

  return (
    <div ref={scope} className="fixed inset-0 z-[70] flex items-end justify-center md:items-center">
      <button type="button" aria-label="Cerrar" data-velo onClick={onCerrar} className="absolute inset-0 bg-abyss/70" />
      <div data-hoja data-lenis-prevent className="relative max-h-[92dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[28px] bg-[linear-gradient(170deg,#143f66,#0a2440)] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-white ring-1 ring-white/10 md:rounded-[28px]">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-extrabold tracking-[0.12em] text-sky-soft">MESA</p>
          {falta.length > 0 && <p className="text-[13px] font-bold text-warn">Falta {falta.join(', ')}</p>}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {AREAS.map((a) => (
            <button key={a.id} type="button" onClick={() => cambiar('area', a.id)}
              className={cn('h-11 rounded-[12px] px-3.5 text-[15px] font-bold ring-1', m.area === a.id ? 'bg-sky text-abyss ring-sky' : 'bg-white/5 text-white/80 ring-white/15')}>
              {a.nombre}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-[5.5rem_1fr] gap-2">
          <input inputMode="numeric" placeholder="N°" value={m.numero ?? ''} onChange={(e) => cambiar('numero', e.target.value ? Number(e.target.value.replace(/\D/g, '')) : null)} className={cn(campo, 'text-center tabular')} />
          <input placeholder="Nombre" value={m.cliente} onChange={(e) => cambiar('cliente', e.target.value)} className={cn(campo, !m.cliente && 'ring-warn/70')} />
        </div>
        <input inputMode="decimal" placeholder="Monto Bs." value={m.monto ?? ''} onChange={(e) => cambiar('monto', e.target.value ? Number(e.target.value.replace(/[^\d.]/g, '')) : null)} className={cn(campo, 'mt-2 text-[22px] font-black tabular', !m.monto && 'ring-warn/70')} />

        <p className="mt-4 text-[12px] font-extrabold tracking-[0.1em] text-sky-soft/70">CUENTA</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {CUENTAS.map((c) => (
            <button key={c.id} type="button" onClick={() => cambiar('cuenta', c.id)}
              className={cn('h-12 rounded-[14px] text-[15px] font-bold ring-1', m.cuenta === c.id ? 'bg-white text-abyss ring-white' : 'bg-white/5 text-white/80 ring-white/15')}>
              {c.nombre}
            </button>
          ))}
        </div>

        <p className="mt-4 text-[12px] font-extrabold tracking-[0.1em] text-sky-soft/70">COMBO</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {COMBOS.map((c) => (
            <button key={c.id} type="button" onClick={() => setM((x) => ({ ...x, combo: c.id, pm: !!c.pm }))}
              className={cn('h-11 rounded-[12px] px-3 text-[14px] font-bold ring-1', m.combo === c.id ? (c.pm ? 'bg-sky text-abyss ring-sky' : 'bg-white text-abyss ring-white') : 'bg-white/5 text-white/80 ring-white/15')}>
              {c.nombre}
            </button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-[auto_1fr] gap-2">
          <button type="button" onClick={onBorrar} className="h-14 rounded-[18px] bg-white/5 px-5 text-[16px] font-bold text-white/80 ring-1 ring-white/15">Borrar</button>
          <button type="button" onClick={() => onGuardar(m)} className="h-14 rounded-[18px] bg-sky text-[18px] font-black text-abyss">Listo</button>
        </div>
      </div>
    </div>
  )
}
