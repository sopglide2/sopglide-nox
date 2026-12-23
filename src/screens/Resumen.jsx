import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { clave as claveFecha, MESES } from '@/lib/fechas'
import { calcularResumen } from '@/lib/resumen/calculo'
import { cargarMesas } from '@/lib/mesas/guardado'
import { cargarCaja } from '@/lib/caja/guardado'
import { cargarPagos } from '@/lib/personal/guardado'
import { cargarPrecios, cargarProductoNoche } from '@/lib/producto/guardado'
import { PRECIOS_BASE } from '@/data/precios'
import CountUp from '@/components/ui/CountUp'

const miles = (n) => Math.abs(Math.round(n)).toLocaleString('es-BO')
const NOMBRES = { ventas: 'Ventas', mesas: 'Mesas', personal: 'Personal', extras: 'Extras', producto: 'Producto' }

/**
 * Resumen de la noche: una cascada que baja de lo que entró a la ganancia.
 * Cada barra flota donde quedó la cuenta; la última (oscura) es lo que queda para Pacha.
 */
export default function Resumen({ fecha, onCerrar }) {
  const llave = claveFecha(fecha)
  const scope = useRef(null)
  const r = useMemo(() => calcularResumen({
    mesas: cargarMesas(llave),
    caja: cargarCaja(llave),
    pagos: cargarPagos(llave),
    producto: cargarProductoNoche(llave),
    precios: { ...PRECIOS_BASE, ...cargarPrecios() },
  }), [llave])
  const [pdf, setPdf] = useState(null) // módulo del PDF, cargado de antemano para que "Compartir" abra al toque
  const [armando, setArmando] = useState(false)

  useEffect(() => { import('@/lib/resumen/pdf').then(setPdf) }, [])

  // Barras de la cascada: cada una va de donde quedó la cuenta a donde queda después.
  const barras = useMemo(() => {
    let corre = 0
    const out = r.cascada.map((p) => {
      const desde = corre
      corre += p.monto
      return { ...p, a: Math.min(desde, corre), b: Math.max(desde, corre), sube: p.monto >= 0 }
    })
    out.splice(5, 0, { id: 'resultado', nombre: 'Resultado', monto: r.resultado, a: Math.min(0, r.resultado), b: Math.max(0, r.resultado), linea: true })
    out.push({ id: 'ganancia', nombre: 'Ganancia', monto: r.ganancia, a: Math.min(0, r.ganancia), b: Math.max(0, r.ganancia), final: true })
    return out
  }, [r])
  const min = Math.min(0, ...barras.map((x) => x.a))
  const max = Math.max(1, ...barras.map((x) => x.b))
  const pos = (v) => ((v - min) / (max - min)) * 100

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.timeline()
      .fromTo('[data-t]', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' })
      .fromTo('[data-barra]', { scaleX: 0 }, { scaleX: 1, duration: 0.7, stagger: 0.09, ease: 'expo.out' }, 0.25)
      .fromTo('[data-monto]', { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.09 }, 0.4)
  }, { scope })

  const descargar = async () => {
    if (!pdf || armando) return
    setArmando(true)
    try { await pdf.descargarPdf(fecha, r) } finally { setArmando(false) }
  }

  const faltan = [...new Set(r.faltan.map((k) => (k === 'extras' ? 'personal' : k)))]

  return (
    <div ref={scope} className="fixed inset-0 z-[60] overflow-y-auto bg-[radial-gradient(70%_45%_at_100%_0%,#c7ebfd,transparent_60%),linear-gradient(180deg,#f1f8fd,#dcecf7)] text-ink" data-lenis-prevent>
      <div className="mx-auto w-full max-w-[900px] px-4 pt-[max(10px,env(safe-area-inset-top))] pb-10 md:px-8 md:pt-4">
        <div className="flex items-center justify-between">
          <button type="button" onClick={onCerrar} className="h-11 pr-3 text-[15px] font-bold text-ocean">‹ Sáb {fecha.getDate()} {MESES[fecha.getMonth()].slice(0, 3)}</button>
          <span className="text-[13px] font-black tracking-[0.18em] text-ocean/70">RESUMEN</span>
        </div>

        {/* Ganancia, grande sobre el fondo, sin tarjeta */}
        <div className="mt-4 md:mt-8">
          <p data-t className="text-[12px] font-black tracking-[0.22em] text-ocean">GANANCIA DE PACHA</p>
          <p data-t className="mt-1 text-[56px] leading-[0.9] font-black tracking-[-0.06em] tabular md:text-[104px]">
            <span className="mr-2 align-top text-[20px] tracking-normal text-ocean/60 md:text-[30px]">Bs.</span>
            <CountUp value={Math.round(r.ganancia)} delay={0.5} />
          </p>
          <p data-t className="mt-3 text-[15px] font-semibold text-mute">
            50% de MAMA aparte · <span className="font-black text-ink tabular">Bs. {miles(r.mama)}</span>
          </p>
        </div>

        {/* Cascada */}
        <ul className="mt-7 md:mt-10">
          {barras.map((x) => (
            <li key={x.id} className={cn('grid grid-cols-[84px_1fr] items-center gap-3 md:grid-cols-[120px_1fr] md:gap-5', x.linea ? 'mt-1 mb-2 border-y border-ocean/15 py-2' : 'py-1.5', x.final && 'mt-3')}>
              <span className={cn('text-[14px] font-bold md:text-[16px]', x.final ? 'font-black text-ink' : x.linea ? 'text-ocean' : 'text-ink/70')}>{x.nombre}</span>
              <div className="relative h-11 md:h-12">
                <div
                  data-barra
                  className={cn('absolute inset-y-1 origin-left rounded-[12px]',
                    x.final ? 'bg-abyss shadow-[0_14px_28px_-14px_rgb(7_16_28/0.8)]'
                      : x.linea ? 'inset-y-[18px] rounded-full bg-ocean/30'
                        : x.sube ? 'bg-[linear-gradient(90deg,#7dd3fc,#38bdf8)] shadow-[0_10px_22px_-14px_rgb(3_105_161/0.7)]'
                          : 'border border-ocean/25 bg-[repeating-linear-gradient(135deg,rgb(3_105_161/0.10)_0_6px,transparent_6px_12px)]')}
                  style={{ left: `${pos(x.a)}%`, width: `max(4px, ${pos(x.b) - pos(x.a)}%)` }}
                />
                <span
                  data-monto
                  className={cn('absolute top-1/2 -translate-y-1/2 text-[14px] font-black whitespace-nowrap tabular md:text-[16px]', x.final && ancha(x, pos) ? 'text-white' : 'text-ink')}
                  style={etiqueta(x, pos)}
                >
                  {x.linea || x.final ? '' : x.sube ? '+' : '−'}{miles(x.monto)}
                </span>
              </div>
            </li>
          ))}
        </ul>

        {/* Pachamama: quién le manda la mitad a quién */}
        {r.detalle.mesas.envios.length > 0 && (
          <div data-t className="mt-6 rounded-[22px] border border-white/80 bg-white/70 px-4 py-3 shadow-[0_18px_36px_-26px_rgb(3_60_110/0.5)] md:px-6">
            <p className="text-[12px] font-black tracking-[0.18em] text-ocean">PACHAMAMA · DEPÓSITOS</p>
            <ul className="mt-1">
              {r.detalle.mesas.envios.map((e) => (
                <li key={e.de + e.a} className="flex min-h-11 items-center justify-between gap-3 border-b border-ocean/10 last:border-b-0">
                  <span className="text-[15px] font-bold text-ink/80">{e.de} <span className="text-ocean">→</span> {e.a}</span>
                  <b className="text-[17px] font-black tabular">Bs. {miles(e.monto)}</b>
                </li>
              ))}
            </ul>
          </div>
        )}

        {faltan.length > 0 && (
          <p data-t className="mt-5 rounded-[16px] bg-warn/15 px-4 py-3 text-[14px] font-bold text-[#92400e]">
            Sin enviar: {faltan.map((k) => NOMBRES[k]).join(', ')}
          </p>
        )}

        <button
          data-t
          type="button"
          onClick={descargar}
          disabled={!pdf || armando}
          className="mt-6 flex h-16 w-full items-center justify-center gap-3 rounded-full bg-abyss text-[18px] font-black text-white shadow-[0_22px_40px_-20px_rgb(7_16_28/0.9)] transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          <Flecha /> {armando ? 'Armando…' : 'Descargar PDF'}
        </button>
      </div>
    </div>
  )
}

const ancha = (x, pos) => pos(x.b) - pos(x.a) > 28

/** Dónde va el número: dentro de la barra si cabe, si no a su derecha (o izquierda si no hay lugar). */
function etiqueta(x, pos) {
  const izq = pos(x.a), der = pos(x.b)
  if (x.final && ancha(x, pos)) return { left: `calc(${izq}% + 14px)` }
  if (der > 78) return { right: `calc(${100 - izq}% + 10px)` }
  return { left: `calc(${der}% + 10px)` }
}

const Flecha = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 4v12M6 11l6 6 6-6M5 20h14" />
  </svg>
)
