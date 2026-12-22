import { cn } from '@/lib/cn'

/** Marca de Sopglide Nox: luna celeste sobre noche. */
export default function Logo({ className }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-[11px] bg-abyss shadow-[0_8px_20px_-10px_rgb(3_105_161/0.9)]">
        <span className="absolute inset-0 bg-[radial-gradient(80%_80%_at_80%_10%,rgb(56_189_248/0.9),transparent_60%)]" />
        <span className="relative h-4 w-4 rounded-full bg-sky-soft shadow-[inset_-5px_-2px_0_0_var(--color-abyss)]" />
      </span>
      <span className="leading-none">
        <span className="block text-[17px] font-extrabold tracking-[-0.02em]">Sopglide Nox</span>
        <span className="mt-1 block text-[12px] font-semibold text-mute">Pacha Sunset</span>
      </span>
    </div>
  )
}
