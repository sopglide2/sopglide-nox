import { cn } from '@/lib/cn'
import { asset } from '@/lib/asset'

/** Marca: la llama de Pacha sobre noche + nombre del sistema. */
export default function Logo({ className }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[13px] bg-abyss shadow-[0_8px_20px_-10px_rgb(3_105_161/0.9)]">
        <span className="absolute inset-0 bg-[radial-gradient(80%_80%_at_80%_0%,rgb(56_189_248/0.55),transparent_65%)]" />
        <img src={asset('img/llama.webp')} alt="" className="relative h-8 w-auto" />
      </span>
      <span className="leading-none">
        <span className="block text-[17px] font-extrabold tracking-[-0.02em]">Sopglide Nox</span>
        <span className="mt-1 block text-[12px] font-semibold text-mute">Pacha Sunset</span>
      </span>
    </div>
  )
}

/** Logo "PACHA" (blanco): va sobre fondo oscuro o sobre los degradados. */
export function PachaTexto({ className }) {
  return <img src={asset('img/pacha.webp')} alt="Pacha Bolivian Sunsets" className={cn('h-6 w-auto', className)} />
}
