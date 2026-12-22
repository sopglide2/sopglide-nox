import { forwardRef } from 'react'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { PARTES } from '@/data/partes'

// Degradados de cada tipo de noche: celeste brillante para la que falta
// cerrar, noche profunda con brillo celeste para las cerradas.
export const FONDOS = {
  pendiente:
    'radial-gradient(80% 70% at 10% 0%, #7dd3fc 0, transparent 60%), radial-gradient(70% 70% at 100% 40%, #38bdf8 0, transparent 60%), radial-gradient(90% 80% at 25% 110%, #075985 0, transparent 65%), #0ea5e9',
  abismo:
    'radial-gradient(90% 70% at 90% 0%, rgb(56 189 248 / 0.65) 0, transparent 60%), radial-gradient(70% 60% at 0% 100%, rgb(14 165 233 / 0.35) 0, transparent 60%), linear-gradient(165deg, #0c1a2e, #04080f)',
  oceano:
    'radial-gradient(80% 60% at 10% 5%, rgb(125 211 252 / 0.55) 0, transparent 60%), radial-gradient(80% 70% at 100% 100%, rgb(2 132 199 / 0.6) 0, transparent 60%), linear-gradient(160deg, #0b3a5c, #061626)',
}

function Barras({ enviadas = [], oscuro }) {
  return (
    <div className="mt-3 flex gap-1.5 md:mt-4">
      {PARTES.map((p) => {
        const lista = enviadas.includes(p.id)
        return (
          <i
            key={p.id}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              lista ? (oscuro ? 'bg-ink/80' : 'bg-white') : oscuro ? 'bg-ink/10' : 'bg-white/25',
              !lista && enviadas.length > 0 && !oscuro &&
                'bg-[repeating-linear-gradient(90deg,#fde68a_0_5px,rgb(255_255_255/0.25)_5px_9px)]',
            )}
          />
        )
      })}
    </div>
  )
}

/**
 * Hoja de un sábado. tipo: 'cerrada' | 'pendiente' | 'proxima' | 'vacia'.
 * El número grande es la fecha; abajo, el resultado o lo que falta.
 */
const NocheCard = forwardRef(function NocheCard({ fecha, tipo, fondo, noche, dias, onAbrir }, ref) {
  const clara = tipo === 'proxima' || tipo === 'vacia'
  const falta = noche ? 5 - noche.enviadas.length : 5

  let etiqueta = 'Sin datos'
  let linea = '—'
  if (tipo === 'cerrada') { etiqueta = '✓ Cerrado'; linea = bs(noche.resultado) }
  if (tipo === 'pendiente') { etiqueta = falta === 1 ? 'Falta 1' : `Faltan ${falta}`; linea = `${5 - falta} de 5` }
  if (tipo === 'proxima') { etiqueta = 'Próximo'; linea = dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : `En ${dias} días` }

  return (
    <button
      ref={ref}
      type="button"
      onClick={(e) => onAbrir?.(e.currentTarget)}
      data-card
      className={cn(
        'grano relative flex h-[232px] min-w-0 flex-col overflow-hidden rounded-[26px] p-4 text-left will-change-transform md:h-[clamp(320px,52vh,500px)] md:rounded-[32px] md:p-5',
        clara
          ? 'vidrio text-ink'
          : 'text-white ring-1 ring-white/10 shadow-[0_30px_60px_-30px_rgb(3_60_110/0.75),inset_0_1px_0_rgb(255_255_255/0.3)]',
        tipo === 'vacia' && 'opacity-60',
      )}
      style={clara ? undefined : { background: FONDOS[fondo] }}
    >
      <div className="relative flex items-center justify-between gap-2">
        <span className="text-[13px] font-extrabold tracking-[0.1em] md:text-[15px]">SÁB</span>
        <span
          className={cn(
            'truncate rounded-full px-2.5 py-1 text-[11px] font-bold md:text-[12px]',
            clara ? 'bg-ink/5 text-mute' : 'bg-white/20 backdrop-blur-md',
            tipo === 'pendiente' && 'bg-abyss/85 text-sky-soft',
          )}
        >
          {etiqueta}
        </span>
      </div>
      <div data-num className="relative mt-auto -ml-1 text-[88px] leading-[0.9] font-black tracking-[-0.07em] tabular md:text-[clamp(96px,11vw,150px)]">
        {fecha.getDate()}
      </div>
      <div className="relative mt-1.5 truncate text-[17px] font-extrabold tracking-[-0.02em] tabular md:text-[24px]">{linea}</div>
      <Barras enviadas={noche?.enviadas} oscuro={clara} />
    </button>
  )
})

export default NocheCard
