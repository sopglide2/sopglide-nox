import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { MESES } from '@/lib/fechas'
import { PARTES } from '@/data/partes'
import { FONDOS } from '@/components/inicio/NocheCard'
import CountUp from '@/components/ui/CountUp'
import { PachaTexto } from '@/components/ui/Logo'
import Producto from '@/screens/Producto'
import Mesas from '@/screens/Mesas'
import Caja from '@/screens/Caja'
import Personal from '@/screens/Personal'
import Resumen from '@/screens/Resumen'
import { cargarPagos } from '@/lib/personal/guardado'
import { cargarCaja } from '@/lib/caja/guardado'
import { cargarMesas } from '@/lib/mesas/guardado'
import { clave } from '@/lib/fechas'
import { cargarProductoNoche } from '@/lib/producto/guardado'
import { bajar } from '@/lib/nube'
import { useAuth, puede } from '@/providers/AuthProvider'

// Parte de la pantalla → nombre con que se guarda (y se da permiso) en línea.
const EN_LINEA = { mesas: 'mesas', ventas: 'caja', personal: 'pagos', extras: 'pagos', producto: 'producto' }

/**
 * Detalle de un sábado. Se abre "creciendo" desde su tarjeta del inicio
 * (la misma hoja se estira hasta ser la cabecera) y vuelve igual al cerrar.
 */
export default function Noche({ fecha, noche, fondo, el, onCerrar }) {
  const scope = useRef(null)
  const hero = useRef(null)
  const tl = useRef(null)
  const [parte, setParte] = useState(null)
  const [productoEnviado, setProductoEnviado] = useState(() => !!cargarProductoNoche(clave(fecha))?.enviado)
  const [mesasEnviado, setMesasEnviado] = useState(() => !!cargarMesas(clave(fecha))?.enviado)
  const [cajaEnviado, setCajaEnviado] = useState(() => !!cargarCaja(clave(fecha))?.enviado)
  const [pagosEnviado, setPagosEnviado] = useState(() => !!cargarPagos(clave(fecha))?.enviado)
  const { acceso } = useAuth()
  const [listo, setListo] = useState(0) // sube cuando llega lo último de Supabase

  // Al abrir el sábado se baja lo último que mandó cada persona.
  useEffect(() => {
    let vivo = true
    const k = clave(fecha)
    bajar(k).then(() => {
      if (!vivo) return
      setProductoEnviado(!!cargarProductoNoche(k)?.enviado)
      setMesasEnviado(!!cargarMesas(k)?.enviado)
      setCajaEnviado(!!cargarCaja(k)?.enviado)
      setPagosEnviado(!!cargarPagos(k)?.enviado)
      setListo((n) => n + 1)
    })
    return () => { vivo = false }
  }, [fecha])

  useGSAP(() => {
    document.documentElement.style.overflow = 'hidden'
    if (prefersReducedMotion() || !el) return
    const r = el.getBoundingClientRect()
    const h = hero.current.getBoundingClientRect()
    tl.current = gsap.timeline()
      .set(el, { opacity: 0 })
      .from(hero.current, {
        x: r.left - h.left, y: r.top - h.top, width: r.width, height: r.height,
        borderRadius: 32, duration: 0.85, ease: 'expo.inOut',
      })
      .fromTo('[data-fondo]', { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0)
      .fromTo('[data-t]', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' }, 0.55)
      .fromTo('[data-parte]', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' }, 0.7)
    return () => { document.documentElement.style.overflow = '' }
  }, { scope })

  const cerrar = () => {
    document.documentElement.style.overflow = ''
    if (!tl.current) { onCerrar(); return }
    tl.current.eventCallback('onReverseComplete', () => { gsap.set(el, { opacity: 1 }); onCerrar() })
    tl.current.timeScale(1.6).reverse()
  }

  const extra = [productoEnviado && 'producto', mesasEnviado && 'mesas', cajaEnviado && 'ventas', pagosEnviado && 'personal', pagosEnviado && 'extras'].filter(Boolean)
  const enviadas = [...new Set([...noche.enviadas, ...extra])]
  const listas = enviadas.length

  return (
    <div ref={scope} className="fixed inset-0 z-50 overflow-y-auto overscroll-contain" data-lenis-prevent>
      <div data-fondo className="fixed inset-0 bg-[linear-gradient(165deg,#12406a,#0b2c4c_40%,#08192d_75%,#061221)]" />
      <div
        ref={hero}
        className="grano relative overflow-hidden text-white"
        style={{ background: FONDOS[fondo] }}
      >
        <div className="mx-auto max-w-[1240px] px-4 pt-[max(18px,env(safe-area-inset-top))] pb-12 md:px-8 md:pb-14">
          <div className="flex items-center justify-between">
            <button data-t type="button" onClick={cerrar} className="h-11 text-[16px] font-bold text-white/90 capitalize">‹ {MESES[fecha.getMonth()]}</button>
            <PachaTexto className="h-7 opacity-90 md:h-9" />
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <h2 data-t className="text-[26px] leading-none font-black tracking-[-0.04em] md:text-[34px]">
              Sáb {fecha.getDate()} <span className="font-bold opacity-70">{MESES[fecha.getMonth()].slice(0, 3)}</span>
            </h2>
            <div data-t className="flex gap-2">
              <div className="rounded-[16px] border border-white/25 bg-white/15 px-3 py-2">
                <p className="text-[11px] font-bold opacity-85">{noche.cerrada ? 'Resultado' : 'Entró'}</p>
                <CountUp value={noche.cerrada ? noche.resultado : noche.entro} prefix="Bs. " delay={0.6} className="block text-[18px] font-black tracking-[-0.03em] md:text-[22px]" />
              </div>
              <div className="rounded-[16px] border border-white/25 bg-white/15 px-3 py-2">
                <p className="text-[11px] font-bold opacity-85">Partes</p>
                <p className="text-[18px] font-black tracking-[-0.03em] md:text-[22px]">{listas} de 5</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative mx-auto -mt-7 grid max-w-[1240px] gap-3 px-4 pb-4 sm:grid-cols-2 md:-mt-10 md:grid-cols-5 md:px-8">
        {PARTES.map((p) => {
          const lista = enviadas.includes(p.id)
          const abre = puede(acceso, EN_LINEA[p.id])
          return (
            <button
              key={p.id}
              type="button"
              data-parte
              disabled={!abre}
              onClick={() => abre && setParte(p.id)}
              className={cn('flex min-h-[96px] md:min-h-[132px] flex-col rounded-[24px] border border-line bg-white p-4 text-left shadow-[0_18px_40px_-26px_rgb(7_16_28/0.35)]', !lista && 'ring-2 ring-warn/60', abre && 'transition-transform active:scale-[0.98]')}
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-extrabold tracking-[0.06em] text-ocean uppercase">{p.nombre}</span>
                <span className={cn('grid h-6 w-6 place-items-center rounded-full text-[12px] font-black text-white', lista ? 'bg-abyss' : 'bg-warn')}>{lista ? '✓' : '!'}</span>
              </div>
              <p className="mt-auto text-[20px] leading-tight font-black tracking-[-0.03em]">{p.detalle}</p>
              <p className="text-[13px] font-semibold text-mute">{lista ? 'Enviado' : 'Sin enviar'}{abre && <span className="text-ocean"> · Abrir ›</span>}</p>
            </button>
          )
        })}
      </div>

      {acceso?.rol === 'admin' && (
        <div className="relative mx-auto max-w-[1240px] px-4 pb-12 md:px-8">
          <button
            type="button"
            data-parte
            onClick={() => setParte('resumen')}
            className="flex min-h-[88px] w-full items-center justify-between rounded-[24px] border border-white/15 bg-[linear-gradient(120deg,#0c2a4a,#061221)] px-5 text-left text-white shadow-[0_24px_44px_-26px_rgb(0_0_0/0.8)] transition-transform active:scale-[0.99] md:min-h-[104px] md:px-7"
          >
            <span>
              <span className="block text-[13px] font-extrabold tracking-[0.18em] text-sky-soft uppercase">Resumen</span>
              <span className="block text-[20px] font-black tracking-[-0.03em] md:text-[24px]">Ganancia y PDF</span>
            </span>
            <span className="text-[15px] font-bold text-sky-soft">{listas === 5 ? 'Listo' : `Faltan ${5 - listas}`} ›</span>
          </button>
        </div>
      )}

      {parte === 'resumen' && <Resumen key={listo} fecha={fecha} onCerrar={() => setParte(null)} />}
      {parte === 'mesas' && (
        <Mesas key={listo} fecha={fecha} onCerrar={() => setParte(null)} onEnviado={() => setMesasEnviado(true)} />
      )}
      {parte === 'ventas' && (
        <Caja key={listo} fecha={fecha} onCerrar={() => setParte(null)} onEnviado={() => setCajaEnviado(true)} />
      )}
      {(parte === 'personal' || parte === 'extras') && (
        <Personal key={listo} fecha={fecha} onCerrar={() => setParte(null)} onEnviado={() => setPagosEnviado(true)} />
      )}
      {parte === 'producto' && (
        <Producto key={listo} fecha={fecha} onCerrar={() => setParte(null)} onEnviado={() => setProductoEnviado(true)} />
      )}
    </div>
  )
}
