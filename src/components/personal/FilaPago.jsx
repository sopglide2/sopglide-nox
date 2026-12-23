import { useRef } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { totalExtra } from '@/lib/personal/calculo'
import PadFirma, { FirmaVista } from '@/components/personal/Firma'

const miles = (n) => (Number(n) || 0).toLocaleString('es-BO', { maximumFractionDigits: 2 })
const CAMPO = 'h-11 w-full min-w-0 bg-transparent text-[17px] font-semibold text-ink outline-none placeholder:text-ink/25 read-only:text-ink/80'
const soloNum = (v) => v.replace(/[^\d.,]/g, '')

/** Una línea de la planilla: datos + celda de firma; al tocar la celda se abre la hoja para firmar ahí mismo. */
export default function FilaPago({ fila, numero, abierta, onAbrir, onCerrar, onCambio }) {
  const caja = useRef(null)
  const extra = fila.tipo === 'extra'
  const firmada = !!fila.firma?.trazos?.length
  const monto = extra ? totalExtra(fila) : Number(soloNum(fila.monto ?? '').replace(',', '.')) || 0
  const titulo = extra ? fila.concepto : fila.nombre
  const pie = titulo || (extra ? 'Gasto' : 'Nombre')

  useGSAP(() => {
    if (!abierta || prefersReducedMotion()) return
    gsap.fromTo(caja.current, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.55, ease: 'expo.out' })
  }, { dependencies: [abierta] })

  const cerrarCon = (fn) => {
    if (prefersReducedMotion() || !caja.current) { fn(); return }
    gsap.to(caja.current, { height: 0, opacity: 0, duration: 0.45, ease: 'expo.inOut', onComplete: fn })
  }

  const celdaFirma = (
    <button
      type="button"
      onClick={() => (abierta ? cerrarCon(onCerrar) : onAbrir())}
      disabled={!firmada && monto <= 0}
      className={cn(
        'relative flex h-14 w-full items-center justify-center overflow-hidden rounded-[16px] transition-colors disabled:opacity-40',
        firmada ? 'bg-sky/5' : 'border-[1.5px] border-dashed border-ocean/35 text-ocean active:bg-sky/10',
        abierta && !firmada && 'border-solid border-ocean bg-sky/10',
      )}
    >
      {firmada
        ? <FirmaVista firma={fila.firma} className="h-full w-full" />
        : <span className="flex items-center gap-2 text-[15px] font-black"><Pluma /> Firmar</span>}
    </button>
  )

  return (
    <li data-fila className="border-b border-ocean/10 last:border-b-0">
      <div className={cn('grid items-center gap-x-3 gap-y-1 py-2', extra
        ? 'grid-cols-[1fr_56px_80px] md:grid-cols-[28px_1fr_64px_96px_110px_210px]'
        : 'grid-cols-[1fr_110px] md:grid-cols-[28px_1fr_150px_210px]')}>
        <span className="hidden text-[13px] font-black text-ocean/40 tabular md:block">{numero}</span>
        <input
          className={CAMPO}
          placeholder={extra ? 'Almuerzo' : 'Nombre'}
          value={titulo ?? ''}
          readOnly={firmada}
          onChange={(e) => onCambio(extra ? { concepto: e.target.value } : { nombre: e.target.value })}
        />
        {extra ? (
          <>
            <label className="flex items-center gap-1 text-ocean/40">
              <input className={cn(CAMPO, 'text-right tabular')} inputMode="numeric" placeholder="1" value={fila.cantidad ?? ''} readOnly={firmada}
                onChange={(e) => onCambio({ cantidad: soloNum(e.target.value) })} />
              <span className="text-[15px] font-bold">×</span>
            </label>
            <input className={cn(CAMPO, 'text-right tabular')} inputMode="decimal" placeholder="Precio" value={fila.precio ?? ''} readOnly={firmada}
              onChange={(e) => onCambio({ precio: soloNum(e.target.value) })} />
            <p className="text-right text-[19px] font-black tracking-[-0.02em] tabular max-md:col-start-3 max-md:row-start-2">
              <span className="text-[13px] font-bold text-ocean/50">Bs. </span>{miles(monto)}
            </p>
          </>
        ) : (
          <label className="flex items-baseline justify-end gap-1">
            <span className="text-[13px] font-bold text-ocean/50">Bs.</span>
            <input className={cn(CAMPO, 'w-[6ch] text-right text-[19px] font-black tracking-[-0.02em] tabular')} inputMode="decimal" placeholder="0" value={fila.monto ?? ''} readOnly={firmada}
              onChange={(e) => onCambio({ monto: soloNum(e.target.value) })} />
          </label>
        )}
        <div className={cn('col-span-2 md:col-span-1', extra && 'max-md:col-start-1 max-md:row-start-2')}>{celdaFirma}</div>
      </div>

      {abierta && (
        <div ref={caja} className="overflow-hidden">
          <div className="pt-1 pb-4">
            <PadFirma
              inicial={fila.firma}
              pie={pie}
              onBorrar={() => firmada && onCambio({ firma: null })}
              onListo={(firma) => { onCambio({ firma }); cerrarCon(onCerrar) }}
            />
          </div>
        </div>
      )}
    </li>
  )
}

function Pluma() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 20c3-1 5-1 8 0s5 1 8 0" opacity=".45" />
      <path d="M15.5 3.5l5 5L10 19l-6 1 1-6z" />
    </svg>
  )
}
