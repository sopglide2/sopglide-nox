import { useRef, useState } from 'react'
import { cn } from '@/lib/cn'

/**
 * Caja para soltar o elegir archivos: el PDF "Uso total" del PayPos y,
 * la primera vez, el Excel de la admin (de ahí salen los precios).
 */
export default function SubirPdf({ onArchivos, leyendo, error, pideExcel }) {
  const input = useRef(null)
  const [encima, setEncima] = useState(false)
  const tomar = (lista) => { const a = [...(lista ?? [])]; if (a.length) onArchivos(a) }

  return (
    <button
      type="button"
      onClick={() => input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setEncima(true) }}
      onDragLeave={() => setEncima(false)}
      onDrop={(e) => { e.preventDefault(); setEncima(false); tomar(e.dataTransfer.files) }}
      disabled={leyendo}
      className={cn(
        'relative flex min-h-[240px] w-full flex-col items-center justify-center gap-3 rounded-[28px] border-2 border-dashed border-sky/50 bg-white/[0.04] p-6 text-center text-white transition-[transform,border-color] active:scale-[0.99]',
        encima && 'scale-[1.01] border-sky-soft bg-white/[0.08]',
      )}
    >
      <span className="grid h-16 w-16 place-items-center rounded-[20px] bg-sky text-[30px] font-black text-abyss shadow-[0_14px_30px_-12px_rgb(56_189_248/0.9)]">
        {leyendo ? '…' : '↑'}
      </span>
      <span className="text-[22px] font-black tracking-[-0.02em]">{leyendo ? 'Leyendo…' : 'Sube el PDF de uso'}</span>
      <span className="text-[14px] font-semibold text-sky-soft/80">
        {pideExcel ? 'Junto con tu Excel, para los precios (solo la primera vez).' : 'Toca o arrástralo aquí.'}
      </span>
      {error && <span className="rounded-full bg-warn px-3 py-1 text-[13px] font-bold text-abyss">{error}</span>}
      <input
        ref={input}
        type="file"
        multiple
        accept="application/pdf,.pdf,.xlsx"
        className="hidden"
        onChange={(e) => { tomar(e.target.files); e.target.value = '' }}
      />
    </button>
  )
}
