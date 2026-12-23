import { useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { clave as claveFecha, MESES } from '@/lib/fechas'
import { calcularPagos, nuevaFila, cargarPagos, guardarPagos } from '@/lib/personal/calculo'
import FilaPago from '@/components/personal/FilaPago'

const miles = (n) => (Number(n) || 0).toLocaleString('es-BO', { maximumFractionDigits: 2 })
const vacias = (tipo, n) => Array.from({ length: n }, () => nuevaFila(tipo))

/**
 * Parte "Pagos": planilla de firmas de la noche.
 * Personal (nombre, monto, firma) y Extras (gasto, cantidad × precio, firma).
 * Cada uno firma en el iPad con el Apple Pencil ahí mismo, en su línea.
 */
export default function Personal({ fecha, onCerrar, onEnviado }) {
  const llave = claveFecha(fecha)
  const scope = useRef(null)
  const guardado = useRef(cargarPagos(llave)).current
  const [personal, setPersonal] = useState(guardado?.personal ?? vacias('personal', 3))
  const [extras, setExtras] = useState(guardado?.extras ?? vacias('extra', 1))
  const [enviado, setEnviado] = useState(guardado?.enviado ?? false)
  const [abierta, setAbierta] = useState(null)
  const r = calcularPagos(personal, extras)
  const faltan = r.filas - r.firmadas
  const fechaTexto = `Sáb ${fecha.getDate()} ${MESES[fecha.getMonth()].slice(0, 3)}`

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-hoja]', { y: 40, opacity: 0, rotate: -1.2 }, { y: 0, opacity: 1, rotate: 0, duration: 0.8, ease: 'expo.out', stagger: 0.1 })
  }, { scope })

  const guardar = (p, e, env = false) => guardarPagos(llave, { personal: p, extras: e, enviado: env })

  const cambiar = (tipo, id, cambios) => {
    const set = tipo === 'extra' ? setExtras : setPersonal
    set((prev) => {
      const sig = prev.map((f) => (f.id === id ? { ...f, ...cambios } : f))
      if (tipo === 'extra') guardar(personal, sig); else guardar(sig, extras)
      return sig
    })
    setEnviado(false)
  }
  const agregar = (tipo) => {
    if (tipo === 'extra') setExtras((p) => [...p, nuevaFila('extra')])
    else setPersonal((p) => [...p, nuevaFila('personal')])
  }
  const enviar = () => { setEnviado(true); guardar(personal, extras, true); onEnviado?.() }

  const seccion = (titulo, tipo, filas, total, cabeza) => (
    <section data-hoja className="hoja relative rounded-[28px] bg-white px-4 pt-4 pb-2 shadow-[0_30px_60px_-40px_rgb(7_16_28/0.55),0_1px_0_rgb(255_255_255)_inset] md:rounded-[34px] md:px-7 md:pt-6">
      <header className="flex items-baseline justify-between">
        <h3 className="text-[13px] font-black tracking-[0.18em] text-ocean uppercase">{titulo}</h3>
        <p className="text-[22px] font-black tracking-[-0.03em] tabular md:text-[26px]"><span className="text-[13px] font-bold text-ocean/50">Bs. </span>{miles(total)}</p>
      </header>
      <div className={cn('mt-2 hidden border-b border-ocean/15 pb-2 text-[11px] font-bold tracking-[0.08em] text-ocean/45 uppercase md:grid md:gap-x-3', tipo === 'extra' ? 'md:grid-cols-[28px_1fr_64px_96px_110px_210px]' : 'md:grid-cols-[28px_1fr_150px_210px]')}>
        {cabeza.map((c, i) => <span key={i} className={cn(i > 1 && i < cabeza.length - 1 && 'text-right', i === cabeza.length - 1 && 'text-center')}>{c}</span>)}
      </div>
      <ul>
        {filas.map((f, i) => (
          <FilaPago
            key={f.id}
            fila={f}
            numero={i + 1}
            abierta={abierta === f.id}
            onAbrir={() => setAbierta(f.id)}
            onCerrar={() => setAbierta((a) => (a === f.id ? null : a))}
            onCambio={(c) => cambiar(tipo, f.id, c)}
          />
        ))}
      </ul>
      <button type="button" onClick={() => agregar(tipo)} className="h-12 w-full text-left text-[15px] font-black text-ocean">+ {tipo === 'extra' ? 'Gasto' : 'Persona'}</button>
    </section>
  )

  return (
    <div ref={scope} className="fixed inset-0 z-[60] overflow-y-auto bg-[radial-gradient(60%_40%_at_0%_0%,#bfe6fb,transparent_60%),linear-gradient(180deg,#e4f2fb,#d3e8f5)] text-ink" data-lenis-prevent>
      <div className="mx-auto w-full max-w-[980px] px-3 pt-[max(10px,env(safe-area-inset-top))] pb-10 md:px-6 md:pt-4">
        <div className="flex items-center justify-between">
          <button type="button" onClick={onCerrar} className="h-11 pr-3 text-[15px] font-bold text-ocean">‹ {fechaTexto}</button>
          <span className="text-[13px] font-black tracking-[0.18em] text-ocean/70">PAGOS</span>
        </div>

        {/* Total que sale hoy */}
        <div data-hoja className="mt-1 flex items-end justify-between gap-3 rounded-[28px] bg-[linear-gradient(140deg,#0c2a4a,#061221)] px-5 py-4 text-white shadow-[0_30px_50px_-30px_rgb(3_30_60/0.8)] md:rounded-[34px] md:px-7 md:py-5">
          <div>
            <p className="text-[12px] font-black tracking-[0.2em] text-sky-soft">SALE HOY</p>
            <p className="mt-1 text-[44px] leading-none font-black tracking-[-0.05em] tabular md:text-[64px]">
              <span className="mr-1.5 text-[18px] tracking-normal text-sky-soft md:text-[24px]">Bs.</span>{miles(r.total)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[12px] font-bold text-sky-200">Firmas</p>
            <p className="text-[26px] leading-none font-black tracking-[-0.03em] tabular md:text-[32px]">{r.firmadas}<span className="text-white/40">/{r.filas}</span></p>
          </div>
        </div>

        <div className="mt-3 grid gap-3 md:mt-4 md:gap-4">
          {seccion('Personal', 'personal', personal, r.totalPersonal, ['#', 'Nombre', 'Monto', 'Firma'])}
          {seccion('Extras', 'extra', extras, r.totalExtras, ['#', 'Gasto', 'Cant.', 'Precio', 'Total', 'Firma'])}
        </div>

        <button
          type="button"
          onClick={enviar}
          disabled={enviado || !r.filas || faltan > 0}
          className={cn('mt-4 flex h-16 w-full items-center justify-center rounded-[24px] text-[18px] font-black transition-transform',
            enviado ? 'bg-white/60 text-ocean' : 'bg-abyss text-white shadow-[0_18px_30px_-16px_rgb(7_16_28/0.8)] active:scale-[0.98] disabled:bg-abyss/40')}
        >
          {enviado ? '✓ Enviado' : faltan > 0 ? `Faltan ${faltan} firma${faltan > 1 ? 's' : ''}` : 'Enviar'}
        </button>
      </div>
    </div>
  )
}
