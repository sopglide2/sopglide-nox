import { useRef } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'

/** Botón redondo de micrófono. Mientras escucha, un anillo respira. */
export default function Microfono({ escuchando, onClick, className }) {
  const scope = useRef(null)

  useGSAP(() => {
    if (!escuchando || prefersReducedMotion()) return
    gsap.fromTo('[data-onda]', { scale: 1, opacity: 0.55 }, { scale: 1.6, opacity: 0, duration: 1.2, repeat: -1, stagger: 0.4, ease: 'power2.out' })
  }, { scope, dependencies: [escuchando], revertOnUpdate: true })

  return (
    <button
      ref={scope}
      type="button"
      onClick={onClick}
      aria-label={escuchando ? 'Dejar de escuchar' : 'Dictar mesa'}
      className={cn('relative grid h-16 w-16 shrink-0 place-items-center rounded-full transition-transform active:scale-95', className)}
    >
      {escuchando && (
        <>
          <span data-onda className="absolute inset-0 rounded-full bg-sky" />
          <span data-onda className="absolute inset-0 rounded-full bg-sky" />
        </>
      )}
      <span className={cn(
        'relative grid h-16 w-16 place-items-center rounded-full shadow-[0_16px_30px_-12px_rgb(56_189_248/0.9)]',
        escuchando ? 'bg-white text-abyss' : 'bg-sky text-abyss',
      )}>
        {escuchando ? (
          <span className="h-5 w-5 rounded-[5px] bg-abyss" />
        ) : (
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        )}
      </span>
    </button>
  )
}
