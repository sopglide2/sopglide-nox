import { cn } from '@/lib/cn'
import { combo as comboDe } from '@/lib/mesas/catalogo'
import { estado, pagado } from '@/lib/mesas/calculo'

// Colores de cada estado: mesa redonda + 4 sillas.
const ESTILO = {
  libre: { mesa: 'bg-white/[0.04] ring-1 ring-white/15 text-white/45', silla: 'bg-white/10' },
  pagada: { mesa: 'bg-[radial-gradient(circle_at_35%_30%,#7dd3fc,#38bdf8_55%,#0284c7)] text-abyss shadow-[0_12px_26px_-10px_rgb(56_189_248/0.85)]', silla: 'bg-sky/70' },
  falta: { mesa: 'bg-[radial-gradient(circle_at_35%_30%,#fcd34d,#f59e0b_60%,#b45309)] text-abyss shadow-[0_12px_26px_-10px_rgb(245_158_11/0.8)]', silla: 'bg-warn/70' },
  despues: { mesa: 'bg-warn/10 text-warn border-2 border-dashed border-warn', silla: 'bg-warn/40' },
  comision: { mesa: 'bg-[radial-gradient(circle_at_35%_30%,#ffffff,#dbeafe_70%)] text-abyss shadow-[0_12px_26px_-12px_rgb(255_255_255/0.6)]', silla: 'bg-white/60' },
}

/** Una mesa del plano. Se toca para cargar o ver su pago. */
export default function MesaPlano({ numero, mesa, onClick }) {
  const e = estado(mesa)
  const st = ESTILO[e]
  const pm = !!comboDe(mesa?.combo)?.pm
  const monto = pagado(mesa)
  return (
    <button
      type="button"
      data-mesa-plano
      onClick={onClick}
      aria-label={`Mesa ${numero}`}
      className="group relative flex aspect-[1/1.12] min-h-[76px] flex-col items-center justify-start pt-[6%] active:opacity-80"
    >
      <span className="relative block aspect-square w-[78%]">
        <span className={cn('absolute top-0 left-1/2 h-[9%] w-[34%] -translate-x-1/2 rounded-full', st.silla)} />
        <span className={cn('absolute bottom-0 left-1/2 h-[9%] w-[34%] -translate-x-1/2 rounded-full', st.silla)} />
        <span className={cn('absolute top-1/2 left-0 h-[34%] w-[9%] -translate-y-1/2 rounded-full', st.silla)} />
        <span className={cn('absolute top-1/2 right-0 h-[34%] w-[9%] -translate-y-1/2 rounded-full', st.silla)} />
        <span className={cn('absolute inset-[15%] grid place-items-center rounded-full text-[clamp(18px,5vw,26px)] font-black tracking-[-0.04em] tabular', st.mesa)}>
          {numero}
        </span>
        {pm && e !== 'libre' && (
          <span className="absolute top-[4%] right-[2%] rounded-full bg-abyss px-1.5 py-0.5 text-[9px] font-black tracking-[0.04em] text-sky-soft ring-1 ring-sky/50">PM</span>
        )}
      </span>
      <span className={cn('mt-0.5 text-[11px] font-bold tabular md:text-[12px]', e === 'libre' ? 'text-transparent' : e === 'falta' || e === 'despues' ? 'text-warn' : 'text-sky-soft')}>
        {monto ? monto.toLocaleString('es-BO') : '·'}
      </span>
    </button>
  )
}
