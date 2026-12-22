import { cn } from '@/lib/cn'
import { COMBOS, CUENTAS, combo as comboDe } from '@/lib/mesas/catalogo'
import { comboPorMonto } from '@/lib/mesas/calculo'

const SIGUIENTE_CUENTA = { ps: 'parthium', parthium: 'mama', mama: 'ps' }

/** Una fila del libro: número, monto, combo y titular, todo en el mismo lugar. */
export default function FilaMesa({ numero, llave, mesa, activa, onActivar, onCerrar, onCambiar }) {
  const m = mesa ?? {}
  const llena = Number(m.monto) > 0
  const combo = comboDe(m.combo)
  const cuenta = CUENTAS.find((c) => c.id === (m.cuenta || 'ps'))

  const ponerMonto = (v) => {
    const monto = v.replace(/[^\d]/g, '')
    const cambios = { monto }
    // Si todavía no eligió combo, se deduce del monto (980 → Cumpleañero…)
    if (!m.comboElegido) cambios.combo = comboPorMonto(monto)
    onCambiar(cambios)
  }

  const elegirCombo = (id) => onCambiar({ combo: id, comboElegido: true })
  const otraCuenta = () => onCambiar({ cuenta: SIGUIENTE_CUENTA[m.cuenta || 'ps'] })
  const extras = (
    <>
      <Combos elegido={m.combo} onElegir={elegirCombo} />
      <button
        type="button"
        onClick={otraCuenta}
        className="inline-flex h-10 w-[8.5rem] shrink-0 items-center justify-between gap-1 rounded-full bg-sky-50 px-3.5 text-[13px] font-extrabold text-ocean ring-1 ring-sky-100"
      >
        <span className="truncate">{cuenta.corto}</span><span aria-hidden>⇄</span>
      </button>
    </>
  )

  return (
    <div
      data-fila={llave}
      onFocusCapture={onActivar}
      onPointerDown={onActivar}
      className={cn(
        'relative rounded-[16px] px-2 transition-colors md:px-3',
        activa ? 'bg-[linear-gradient(90deg,#e0f2fe,#f0f9ff)] py-2 shadow-[inset_0_0_0_2px_#38bdf8]' : 'border-b border-slate-100 py-1.5',
      )}
    >
      <div className="flex items-center gap-3 md:gap-5">
        <span className={cn('w-9 shrink-0 text-center text-[26px] leading-none font-black tracking-[-0.05em] tabular md:w-11 md:text-[30px]', llena || activa ? 'text-ocean' : 'text-slate-300')}>
          {numero}
        </span>

        <label className="flex h-12 w-[6.25rem] shrink-0 items-baseline gap-1 md:w-[6.5rem]">
          <span className={cn('text-[12px] font-bold', llena ? 'text-slate-400' : 'text-slate-300')}>Bs.</span>
          <input
            inputMode="numeric"
            enterKeyHint="next"
            placeholder="—"
            value={activa ? (m.monto ?? '') : llena ? Number(m.monto).toLocaleString('es-BO') : ''}
            onChange={(e) => ponerMonto(e.target.value)}
            aria-label={`Monto mesa ${numero}`}
            className="h-12 w-full min-w-0 bg-transparent text-[24px] font-black tracking-[-0.04em] text-ink tabular outline-none placeholder:text-slate-200"
          />
        </label>

        {/* iPad: combo y cuenta al lado del monto */}
        <div className="hidden w-[17.5rem] shrink-0 items-center gap-2 md:flex">{(activa || llena) && extras}</div>

        <input
          placeholder={activa ? 'Titular' : ''}
          value={m.cliente ?? ''}
          onChange={(e) => onCambiar({ cliente: e.target.value })}
          onKeyDown={(e) => { if (e.key === 'Enter') onCerrar?.() }}
          enterKeyHint="done"
          aria-label={`Titular mesa ${numero}`}
          className={cn(
            'h-11 min-w-0 flex-1 bg-transparent text-[16px] font-bold text-slate-700 outline-none placeholder:text-slate-300 md:text-[17px]',
            activa && 'border-b-2 border-sky-soft',
          )}
        />
      </div>

      {/* Celular: combo y cuenta debajo */}
      {(activa || llena) && <div className="-mt-0.5 mb-1.5 flex items-center gap-2 pl-12 md:hidden">{extras}</div>}
    </div>
  )
}

/** Combo compacto: un solo botón; al tocarlo sale la lista del propio iPad/celular. */
function Combos({ elegido, onElegir }) {
  const c = comboDe(elegido)
  return (
    <label className={cn(
      'relative inline-flex h-10 w-[8.5rem] shrink-0 items-center justify-between gap-1 rounded-full bg-sky-50 px-3.5 text-[13px] font-extrabold ring-1 ring-sky-100',
      c ? 'text-ocean' : 'text-slate-400',
    )}>
      <span className="truncate">{c ? c.nombre : 'Combo'}</span>
      <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 opacity-70" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 4.5 6 7.5 9 4.5" /></svg>
      <select
        value={elegido ?? ''}
        onChange={(e) => onElegir(e.target.value || null)}
        aria-label="Combo"
        className="absolute inset-0 cursor-pointer appearance-none opacity-0"
      >
        <option value="">Sin combo</option>
        {COMBOS.map((x) => (
          <option key={x.id} value={x.id}>{x.nombre} · {x.precio.toLocaleString('es-BO')}</option>
        ))}
      </select>
    </label>
  )
}
