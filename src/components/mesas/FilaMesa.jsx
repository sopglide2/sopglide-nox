import { cn } from '@/lib/cn'
import { COMBOS, CUENTAS, combo as comboDe } from '@/lib/mesas/catalogo'
import { comboPorMonto } from '@/lib/mesas/calculo'

const SIGUIENTE_CUENTA = { ps: 'parthium', parthium: 'mama', mama: 'ps' }

/** Una fila del libro: número, monto, combo y titular, todo en el mismo lugar. */
export default function FilaMesa({ numero, mesa, activa, onActivar, onCambiar }) {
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

  return (
    <div
      data-fila
      onFocusCapture={onActivar}
      onPointerDown={onActivar}
      className={cn(
        'relative rounded-[18px] px-2 transition-colors md:px-3',
        activa ? 'bg-[linear-gradient(90deg,#e0f2fe,#f0f9ff)] py-2 shadow-[inset_0_0_0_2px_#38bdf8]' : 'border-b border-slate-100 py-1',
      )}
    >
      <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-2 md:grid-cols-[4rem_10rem_minmax(0,1fr)_minmax(0,14rem)] md:gap-3">
        <span className={cn('text-center text-[28px] leading-none font-black tracking-[-0.05em] tabular md:text-[34px]', llena || activa ? 'text-ocean' : 'text-slate-300')}>
          {numero}
        </span>

        <label className="flex h-12 min-w-0 items-baseline gap-1">
          <span className={cn('text-[12px] font-bold', llena ? 'text-slate-400' : 'text-slate-300')}>Bs.</span>
          <input
            inputMode="numeric"
            enterKeyHint="next"
            placeholder="—"
            value={activa ? (m.monto ?? '') : llena ? Number(m.monto).toLocaleString('es-BO') : ''}
            onChange={(e) => ponerMonto(e.target.value)}
            aria-label={`Monto mesa ${numero}`}
            className="h-12 w-full min-w-0 bg-transparent text-[24px] font-black tracking-[-0.04em] text-ink tabular outline-none placeholder:text-slate-200 md:text-[26px]"
          />
        </label>

        {/* Combo: en la fila activa se eligen; en las demás se ve el elegido */}
        <div className="hidden min-w-0 md:block">
          {activa ? (
            <Combos elegido={m.combo} onElegir={(id) => onCambiar({ combo: id, comboElegido: true })} />
          ) : combo ? (
            <Chip combo={combo} />
          ) : null}
        </div>

        <input
          placeholder={activa ? 'Titular' : ''}
          value={m.cliente ?? ''}
          onChange={(e) => onCambiar({ cliente: e.target.value })}
          aria-label={`Titular mesa ${numero}`}
          className={cn(
            'h-11 w-full min-w-0 bg-transparent text-[16px] font-bold text-slate-700 outline-none placeholder:text-slate-300 md:text-[17px]',
            activa && 'border-b-2 border-sky-soft',
          )}
        />
      </div>

      {/* Celular: combos debajo; en ambas, la cuenta */}
      {(activa || (combo && llena)) && (
        <div className="mt-1 flex items-center gap-2 pl-[3.25rem] md:pl-[4.75rem]">
          <div className="min-w-0 flex-1 md:hidden">
            {activa ? <Combos elegido={m.combo} onElegir={(id) => onCambiar({ combo: id, comboElegido: true })} /> : combo && <Chip combo={combo} />}
          </div>
          {activa && (
            <button
              type="button"
              onClick={() => onCambiar({ cuenta: SIGUIENTE_CUENTA[m.cuenta || 'ps'] })}
              className="ml-auto h-10 shrink-0 rounded-full bg-abyss px-4 text-[13px] font-bold text-sky-soft"
            >
              {cuenta.corto} ⇄
            </button>
          )}
          {!activa && m.cuenta && m.cuenta !== 'ps' && (
            <span className="ml-auto rounded-full bg-abyss px-3 py-1 text-[11px] font-bold text-sky-soft">{cuenta.corto}</span>
          )}
        </div>
      )}
    </div>
  )
}

function Chip({ combo }) {
  return (
    <span className={cn('inline-block rounded-full px-3 py-1.5 text-[12px] font-extrabold', combo.pm ? 'bg-abyss text-sky-soft' : 'bg-sky-50 text-ocean')}>
      {combo.nombre}
    </span>
  )
}

function Combos({ elegido, onElegir }) {
  return (
    <div className="-my-1 flex gap-1.5 overflow-x-auto py-1 [scrollbar-width:none]" data-lenis-prevent>
      {COMBOS.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onElegir(c.id)}
          className={cn(
            'h-10 shrink-0 rounded-full px-3.5 text-[13px] font-bold transition-colors',
            elegido === c.id ? 'bg-ocean text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200',
          )}
        >
          {c.nombre}
        </button>
      ))}
    </div>
  )
}
