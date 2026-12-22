import { useRef } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { CUENTAS, combo as comboDe, nombreMesa } from '@/lib/mesas/catalogo'
import { pagado } from '@/lib/mesas/calculo'

const n2 = (n) => n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const n0 = (n) => n.toLocaleString('es-BO')

const Raya = ({ doble }) => <div className={cn('my-2.5 border-t-2 border-ink/70', doble ? 'border-double border-t-4' : 'border-dashed')} />

/** Línea con puntos entre el nombre y el monto, como en un ticket impreso. */
const Linea = ({ izq, der, fuerte }) => (
  <div className={cn('flex items-baseline gap-1.5', fuerte && 'font-extrabold text-ink')}>
    <span className="shrink-0">{izq}</span>
    <span className="mb-1 min-w-3 flex-1 border-b-2 border-dotted border-ink/25" />
    <span className="shrink-0 tabular">{der}</span>
  </div>
)

// Código de barras decorativo (fijo)
const BARRAS = [3, 1, 2, 1, 1, 3, 2, 1, 3, 1, 2, 2, 1, 1, 3, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1]

/** Ticket de caja de la preventa: se "imprime" con cada cambio y suma solo. */
export default function Ticket({ lineas, r, fecha, enviado, onEnviar, className }) {
  const scope = useRef(null)
  const pms = lineas.filter((l) => comboDe(l.combo)?.pm)
  const visto = useRef(false)

  useGSAP(() => {
    if (prefersReducedMotion()) return
    if (!visto.current) {
      visto.current = true
      gsap.fromTo('[data-papel]', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.1, ease: 'power2.inOut' })
      return
    }
    gsap.fromTo('[data-saldo]', { scale: 1.08 }, { scale: 1, duration: 0.5, ease: 'expo.out' })
  }, { scope, dependencies: [r.cobrado, r.saldoSunset] })

  return (
    <div ref={scope} className={cn('relative', className)}>
      <div data-papel className="papel px-5 py-6 font-mono text-[12.5px] leading-[1.55] font-medium text-ink/80 uppercase drop-shadow-[0_18px_22px_rgb(3_60_110/0.25)] md:px-6">
        <div className="text-center">
          <p className="text-[17px] font-extrabold tracking-[0.18em] text-ink">PACHA SUNSET</p>
          <p className="text-[10.5px] tracking-[0.3em] text-ink/50">BOLIVIAN SUNSETS</p>
          <p className="mt-2 text-[12px] font-extrabold tracking-[0.12em] text-ink">— PREVENTA DE MESAS —</p>
        </div>
        <div className="mt-1 flex justify-between text-ink/60">
          <span>{fecha}</span><span className="tabular">{r.ocupadas} {r.ocupadas === 1 ? 'MESA' : 'MESAS'}</span>
        </div>

        <Raya />
        <p className="mb-1 font-extrabold text-ink">CUENTAS</p>
        {CUENTAS.map((c) => <Linea key={c.id} izq={c.nombre} der={n2(r.porCuenta[c.id] ?? 0)} />)}
        <Raya />
        <div className="flex items-baseline justify-between font-extrabold text-ink">
          <span>TOTAL</span><span className="text-[16px] tabular">BS {n2(r.cobrado)}</span>
        </div>

        <Raya doble />
        <div className="grid grid-cols-[1fr_4.5rem_4rem] gap-x-2 font-extrabold text-ink">
          <span>PACHAMAMA</span><span className="text-right">MONTO</span><span className="text-right">50%</span>
        </div>
        {pms.length ? (
          <>
            {pms.map((l) => (
              <div key={l.llave} className="grid grid-cols-[1fr_4.5rem_4rem] gap-x-2 tabular">
                <span className="truncate">{nombreMesa(l)}</span>
                <span className="text-right">{n0(pagado(l))}</span>
                <span className="text-right text-ocean">{n0(pagado(l) / 2)}</span>
              </div>
            ))}
            <div className="mt-1 grid grid-cols-[1fr_4.5rem_4rem] gap-x-2 border-t border-dashed border-ink/40 pt-1 font-extrabold text-ink tabular">
              <span>TOTAL</span><span className="text-right">{n0(r.pachamama)}</span><span className="text-right text-ocean">{n0(r.mama)}</span>
            </div>
            {r.aMama > 0 && <div className="mt-1.5"><Linea izq="DEPOSITAR A MAMA" der={`BS ${n2(r.aMama)}`} fuerte /></div>}
            {r.aSunset > 0 && <Linea izq="VUELVE A SUNSET" der={`BS ${n2(r.aSunset)}`} fuerte />}
          </>
        ) : <p className="text-ink/40">SIN MESAS PACHAMAMA</p>}

        <Raya doble />
        <div className="text-center">
          <p className="font-extrabold tracking-[0.08em] text-ink">SALDO FINAL PACHA SUNSET</p>
          <p data-saldo className="mt-1 inline-block text-[30px] leading-none font-extrabold tracking-[-0.02em] text-ink tabular">BS {n2(r.saldoSunset)}</p>
        </div>
        <Raya />

        <div className="mt-3 flex h-10 items-stretch justify-center gap-[2px]" aria-hidden>
          {BARRAS.map((w, i) => <span key={i} className={i % 2 ? 'bg-transparent' : 'bg-ink/85'} style={{ width: w * 1.6 }} />)}
        </div>
        <p className="mt-1.5 text-center text-[10.5px] tracking-[0.3em] text-ink/45">SOPGLIDE NOX</p>
      </div>

      <button
        type="button"
        onClick={onEnviar}
        disabled={enviado || !r.ocupadas}
        className={cn('mt-3 h-14 w-full rounded-[16px] text-[17px] font-black transition-colors',
          enviado ? 'bg-white/70 text-ocean' : 'bg-sky text-abyss shadow-[0_14px_26px_-14px_rgb(56_189_248/0.9)] disabled:opacity-40')}
      >
        {enviado ? '✓ Enviado' : 'Enviar'}
      </button>
    </div>
  )
}
