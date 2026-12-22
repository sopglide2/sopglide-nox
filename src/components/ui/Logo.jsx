import { cn } from '@/lib/cn'
import { asset } from '@/lib/asset'

/** Logo de Pacha completo: la llama con el texto PACHA debajo (en blanco). */
export default function PachaLogo({ className }) {
  return (
    <div className={cn('flex flex-col items-center gap-1', className)} aria-label="Pacha Bolivian Sunsets" role="img">
      <img src={asset('img/llama.webp')} alt="" className="h-14 w-auto drop-shadow-[0_6px_14px_rgb(0_0_0/0.3)] md:h-[72px]" />
      <img src={asset('img/pacha.webp')} alt="" className="h-6 w-auto drop-shadow-[0_6px_14px_rgb(0_0_0/0.3)] md:h-8" />
    </div>
  )
}

/** Marca del sistema, aparte del logo de Pacha. */
export function SopglideNox({ className }) {
  return (
    <div className={cn('flex items-center gap-2 text-white', className)}>
      <span className="relative grid h-8 w-8 place-items-center overflow-hidden rounded-[10px] bg-abyss ring-1 ring-white/15">
        <span className="absolute inset-0 bg-[radial-gradient(80%_80%_at_80%_10%,rgb(56_189_248/0.9),transparent_60%)]" />
        <span className="relative h-3.5 w-3.5 rounded-full bg-sky-soft shadow-[inset_-4px_-2px_0_0_var(--color-abyss)]" />
      </span>
      <span className="text-[15px] font-extrabold tracking-[-0.02em]">Sopglide Nox</span>
    </div>
  )
}

/** Solo el texto PACHA (para la cabecera de cada noche). */
export function PachaTexto({ className }) {
  return <img src={asset('img/pacha.webp')} alt="Pacha Bolivian Sunsets" className={cn('h-6 w-auto', className)} />
}
