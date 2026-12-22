import { useRef, useState } from 'react'
import { cn } from '@/lib/cn'

/** Caja para soltar o elegir el PDF "Uso total" del PayPos. */
export default function SubirPdf({ onArchivo, leyendo, error }) {
  const input = useRef(null)
  const [encima, setEncima] = useState(false)

  const tomar = (lista) => {
    const f = [...(lista ?? [])].find((x) => x.type === 'application/pdf' || /\.pdf$/i.test(x.name))
    if (f) onArchivo(f)
  }

  return (
    <button
      type="button"
      onClick={() => input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setEncima(true) }}
      onDragLeave={() => setEncima(false)}
      onDrop={(e) => { e.preventDefault(); setEncima(false); tomar(e.dataTransfer.files) }}
      disabled={leyendo}
      className={cn(
        'grano relative flex min-h-[220px] w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-[28px] border-2 border-dashed border-sky/60 p-6 text-center text-white transition-[transform,border-color] active:scale-[0.99]',
        'bg-[radial-gradient(80%_70%_at_20%_0%,rgb(125_211_252/0.35),transparent_60%),linear-gradient(160deg,#0b3a5c,#061626)]',
        encima && 'scale-[1.01] border-sky-soft',
      )}
    >
      <span className="relative grid h-16 w-16 place-items-center rounded-[20px] bg-sky text-[30px] font-black text-abyss shadow-[0_14px_30px_-12px_rgb(56_189_248/0.9)]">
        {leyendo ? '…' : '↑'}
      </span>
      <span className="relative text-[22px] font-black tracking-[-0.02em]">{leyendo ? 'Leyendo…' : 'Sube el PDF de uso'}</span>
      <span className="relative text-[14px] font-semibold text-sky-soft/80">El "USO TOTAL" del PayPos. Toca o arrástralo aquí.</span>
      {error && <span className="relative rounded-full bg-warn px-3 py-1 text-[13px] font-bold text-abyss">{error}</span>}
      <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { tomar(e.target.files); e.target.value = '' }} />
    </button>
  )
}
