import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { clave as claveFecha, MESES } from '@/lib/fechas'
import { CAMPOS, calcularCaja } from '@/lib/caja/calculo'
import { cargarCaja, guardarCaja } from '@/lib/caja/guardado'
import { sumarCierres, mezclarConPaypos } from '@/lib/caja/paypos'
import { supabase } from '@/lib/supabase'

const miles = (n) => Math.round(n).toLocaleString('es-BO')

// Lugar de cada tarjeta en el bento (celular 2 columnas · iPad 4 columnas)
const LUGAR = {
  efectivo: 'col-span-2 md:col-start-3 md:row-start-1',
  qr: 'md:col-start-3 md:row-start-2',
  tarjeta: 'md:col-start-4 md:row-start-2',
  cover: 'md:col-span-2 md:col-start-1 md:row-start-3',
  guardarropia: 'md:col-start-3 md:row-start-3',
}
const TAM = {
  efectivo: 'h-[72px] text-[60px] md:h-[110px] md:text-[100px]',
  cover: 'h-[52px] text-[40px] md:h-[110px] md:text-[100px]',
}
const TAM_CHICA = 'h-[52px] text-[40px] md:h-[80px] md:text-[64px]'
const SUB = { efectivo: 'Cajas', tarjeta: 'POS', qr: 'Cajas', cover: 'Puerta', guardarropia: 'Puerta' }

const VIDRIO = 'bg-[linear-gradient(150deg,rgb(255_255_255/0.72),rgb(255_255_255/0.32))] shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_24px_44px_-28px_rgb(3_60_110/0.45)] ring-1 ring-white/70'
const RELIEVE = 'shadow-[10px_10px_22px_#9cc4de,-10px_-10px_22px_#f7fcff]'
const HUNDIDO = 'shadow-[inset_6px_6px_12px_#a9cde4,inset_-6px_-6px_12px_#f4fbff]'

/** Parte "Caja de la noche": visor con el total y 5 montos en un bento. */
export default function Caja({ fecha, onCerrar, onEnviado }) {
  const llave = claveFecha(fecha)
  const scope = useRef(null)
  const guardado = useRef(cargarCaja(llave)).current
  const [montos, setMontos] = useState(guardado?.montos ?? {})
  const [enviado, setEnviado] = useState(guardado?.enviado ?? false)
  const [activo, setActivo] = useState(null)
  const [manuales, setManuales] = useState(guardado?.manuales ?? []) // montos corregidos a mano
  const [cajas, setCajas] = useState(guardado?.cajas ?? 0) // cajas de PayPos sumadas

  // Cierres de PayPos de esta noche: si llegaron, llenan la caja solos.
  // Si alguien corrigió un monto a mano, se respeta lo suyo.
  useEffect(() => {
    let vivo = true
    supabase.rpc('nox_caja_paypos', { p_fecha: llave }).then(({ data, error }) => {
      if (!vivo || error) return
      const s = sumarCierres(data ?? [])
      if (!s) return
      setCajas(s.cajas)
      const previo = cargarCaja(llave) ?? {}
      const m = mezclarConPaypos(previo.montos ?? {}, previo.manuales ?? [], s)
      setMontos(m)
      if (JSON.stringify(previo.montos) === JSON.stringify(m) && previo.cajas === s.cajas) return
      const cambio = JSON.stringify(previo.montos) !== JSON.stringify(m)
      const enviadoAhora = cambio ? false : !!previo.enviado
      setEnviado(enviadoAhora)
      guardarCaja(llave, { ...previo, montos: m, enviado: enviadoAhora, cajas: s.cajas })
    })
    return () => { vivo = false }
  }, [llave])
  const r = calcularCaja(montos)
  const fechaTexto = `Sáb ${fecha.getDate()} ${MESES[fecha.getMonth()].slice(0, 3)}`

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-tile]', { y: 26, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'expo.out', stagger: 0.06 })
  }, { scope })

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('[data-total]', { scale: 1.04 }, { scale: 1, duration: 0.5, ease: 'expo.out' })
  }, { scope, dependencies: [r.total] })

  // Si el iPad igual desplaza la página al enfocar, la devolvemos a su lugar
  const quieta = () => {
    if (!window.matchMedia('(min-width: 768px)').matches) return
    const volver = () => { window.scrollTo(0, 0); scope.current?.scrollTo(0, 0) }
    requestAnimationFrame(volver); setTimeout(volver, 120); setTimeout(volver, 350)
  }

  const campo = useRef(null)
  const abrir = (id) => {
    setActivo(id)
    campo.current?.focus({ preventScroll: true })
    quieta()
  }

  const poner = (id, v) => {
    const sig = { ...montos, [id]: v.replace(/[^\d]/g, '') }
    const man = manuales.includes(id) ? manuales : [...manuales, id]
    setMontos(sig); setEnviado(false); setManuales(man)
    guardarCaja(llave, { montos: sig, enviado: false, manuales: man, cajas })
  }
  const enviar = () => { setEnviado(true); guardarCaja(llave, { montos, enviado: true, manuales, cajas }); onEnviado?.() }

  return (
    <div ref={scope} className="fixed inset-0 z-[60] overflow-y-auto bg-[radial-gradient(70%_55%_at_100%_0%,#93d8fb,transparent_60%),radial-gradient(60%_50%_at_0%_100%,#b9e3f8,transparent_60%),linear-gradient(160deg,#dcf0fb,#c4e4f6)] text-ink md:overflow-hidden" data-lenis-prevent>
      {/* Un solo campo escondido ARRIBA: el iPad no tiene nada que subir al escribir */}
      <input
        ref={campo}
        inputMode="numeric"
        enterKeyHint="next"
        aria-hidden
        tabIndex={-1}
        value={activo ? (montos[activo] ?? '') : ''}
        onChange={(e) => activo && poner(activo, e.target.value)}
        onBlur={() => setActivo(null)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          const i = CAMPOS.findIndex((c) => c.id === activo)
          if (i < CAMPOS.length - 1) abrir(CAMPOS[i + 1].id); else campo.current.blur()
        }}
        className="pointer-events-none fixed top-0 left-0 h-px w-px text-[16px] opacity-0"
      />
      <div className="mx-auto flex min-h-full w-full max-w-[1240px] flex-col px-3 pt-[max(10px,env(safe-area-inset-top))] pb-6 md:h-full md:px-6 md:pt-4">
        <div className="flex shrink-0 items-center justify-between">
          <button type="button" onClick={onCerrar} className="h-11 pr-3 text-[15px] font-bold text-ocean">‹ {fechaTexto}</button>
          <span className="flex items-center gap-2">
            {cajas > 0 && (
              <span className={cn('rounded-full px-3 py-1 text-[12px] font-bold', 'bg-abyss text-sky-soft')}>
                PayPos · {cajas} {cajas === 1 ? 'caja' : 'cajas'}
              </span>
            )}
            <span className="text-[13px] font-black tracking-[0.18em] text-ocean/70">CAJA</span>
          </span>
        </div>

        <div className="mt-2 grid flex-1 grid-cols-2 gap-3 md:min-h-0 md:grid-cols-4 md:grid-rows-3 md:gap-4">
          {/* Visor */}
          <div data-tile className="relative col-span-2 flex min-h-[230px] flex-col overflow-hidden rounded-[30px] bg-[radial-gradient(70%_90%_at_85%_0%,#0e4f86,transparent_60%),linear-gradient(140deg,#0c2a4a,#061221)] p-5 text-white shadow-[0_34px_60px_-30px_rgb(3_30_60/0.8)] md:row-span-2 md:rounded-[36px] md:p-7">
            <p className="text-[12px] font-black tracking-[0.2em] text-sky-soft">TOTAL VENTAS</p>
            <p data-total className="mt-2 origin-left text-[64px] leading-none font-black tracking-[-0.06em] tabular md:mt-6 md:text-[124px]">
              <span className="mr-2 text-[24px] tracking-normal text-sky-soft md:text-[32px]">Bs.</span>{miles(r.total)}
            </p>
            <div className="mt-auto grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
              {[['Efectivo a entregar', r.efectivo], ['Tarjetas al banco', r.tarjeta], ['QR a la cuenta', r.qr]].map(([t, v]) => (
                <div key={t}>
                  <p className="text-[11px] leading-tight font-bold text-sky-200 md:text-[12px]">{t}</p>
                  <p className="mt-0.5 text-[20px] font-black tracking-[-0.03em] tabular md:text-[26px]">{miles(v)}</p>
                </div>
              ))}
            </div>
          </div>

          {CAMPOS.map((c) => {
            const v = montos[c.id] ?? ''
            const act = activo === c.id
            return (
              <button key={c.id} type="button" data-tile aria-label={c.nombre}
                onPointerDown={(e) => e.preventDefault()}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => abrir(c.id)}
                className={cn('flex min-h-[124px] cursor-text flex-col rounded-[28px] p-4 text-left transition-[box-shadow,background] duration-300 md:min-h-0 md:rounded-[32px] md:p-5',
                  act ? 'bg-[#cfe8f7] ' + HUNDIDO : VIDRIO, LUGAR[c.id])}>
                <span className="flex w-full items-baseline justify-between">
                  <b className="text-[15px] font-black text-ocean md:text-[17px]">{c.nombre} <span className="font-bold text-ocean/50">· Bs.</span></b>
                  <span className="hidden text-[11px] font-bold tracking-[0.08em] text-ocean/50 uppercase md:inline">{SUB[c.id]}</span>
                </span>
                <span data-monto={c.id} className={cn('mt-auto flex items-center leading-none font-black tracking-[-0.06em] tabular', TAM[c.id] ?? TAM_CHICA, act ? 'text-ocean' : Number(v) > 0 ? 'text-ink' : 'text-ink/15')}>
                  {Number(v) > 0 ? miles(Number(v)) : '0'}
                  {act && <i className="ml-1 inline-block h-[0.8em] w-[3px] animate-pulse rounded-full bg-ocean" />}
                </span>
              </button>
            )
          })}

          {/* Enviar: botón con relieve */}
          <button data-tile type="button" onClick={enviar} disabled={enviado || !r.cargados}
            className={cn('col-span-2 flex min-h-[72px] items-center justify-center rounded-[28px] bg-[#d6ecf9] text-[19px] font-black transition-[box-shadow,color] md:col-span-1 md:col-start-4 md:row-start-3 md:min-h-0 md:rounded-[32px]',
              enviado ? HUNDIDO + ' text-ocean' : RELIEVE + ' text-ink active:' + 'shadow-none disabled:opacity-50')}>
            {enviado ? '✓ Enviado' : <span className="flex items-center gap-3">Enviar <i className="grid h-10 w-10 place-items-center rounded-full bg-sky not-italic text-abyss shadow-[0_8px_16px_-6px_rgb(14_165_233/0.8)]">→</i></span>}
          </button>
        </div>
      </div>
    </div>
  )
}
