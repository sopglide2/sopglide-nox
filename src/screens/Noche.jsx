import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { MESES } from '@/lib/fechas'
import { PARTES } from '@/data/partes'
import { FONDOS } from '@/components/inicio/NocheCard'
import CountUp from '@/components/ui/CountUp'
import Atardecer from '@/components/noche/Atardecer'
import { calcularResumen } from '@/lib/resumen/calculo'
import { PRECIOS_BASE } from '@/data/precios'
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
import { cargarPrecios, cargarProductoNoche } from '@/lib/producto/guardado'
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
      .fromTo('[data-noche]', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.3)
      .fromTo('[data-t]', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' }, 0.55)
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

  // Monto de cada parte (lo que ya está guardado en el equipo o bajó de Supabase).
  const r = useMemo(() => {
    const k = clave(fecha)
    return calcularResumen({
      mesas: cargarMesas(k), caja: cargarCaja(k), pagos: cargarPagos(k), producto: cargarProductoNoche(k),
      precios: { ...PRECIOS_BASE, ...cargarPrecios() },
    })
  }, [fecha, listo, parte, listas]) // eslint-disable-line react-hooks/exhaustive-deps
  const MONTO = { mesas: r.preventa, ventas: r.ventas, personal: r.personal, extras: r.extras, producto: r.producto }
  const partes = PARTES.map((p) => ({
    id: p.id, nombre: p.nombre, monto: MONTO[p.id], lista: enviadas.includes(p.id), abre: puede(acceso, EN_LINEA[p.id]),
  }))
  const total = noche.cerrada ? (r.resultado || noche.resultado || 0) : (r.ingresos || noche.entro || 0)

  return (
    <div ref={scope} className="fixed inset-0 z-50 overflow-y-auto overscroll-contain" data-lenis-prevent>
      <div data-fondo className="fixed inset-0 bg-[linear-gradient(165deg,#12406a,#0b2c4c_40%,#08192d_75%,#061221)]" />
      <div
        ref={hero}
        className="relative flex min-h-[100dvh] flex-col overflow-hidden text-white"
        style={{ background: FONDOS[fondo] }}
      >
        {/* El hero llega con el color de su tarjeta y se vuelve cielo de noche */}
        <div data-noche className="absolute inset-0 bg-[radial-gradient(55rem_34rem_at_0%_-10%,rgb(56_189_248/0.45),transparent_62%),linear-gradient(165deg,#12406a,#0b2c4c_45%,#08192d_80%,#061221)]" />
        <div className="relative mx-auto w-full max-w-[1240px] px-4 pt-[max(18px,env(safe-area-inset-top))] md:px-8">
          <div className="flex items-center justify-between">
            <button data-t type="button" onClick={cerrar} className="h-11 text-[16px] font-bold text-white/90 capitalize">‹ {MESES[fecha.getMonth()]}</button>
            <PachaTexto className="h-7 opacity-90 md:h-9" />
          </div>
          <h2 data-t className="mt-1 text-[26px] leading-none font-black tracking-[-0.04em] md:text-[34px]">
            Sáb {fecha.getDate()} <span className="font-bold opacity-60">{MESES[fecha.getMonth()].slice(0, 3)}</span>
          </h2>
        </div>

        <Atardecer key={listo} partes={partes} activa={parte} retraso={el && !prefersReducedMotion() ? 0.7 : 0.1} onAbrir={setParte}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div data-t>
              <p className="text-[12px] font-extrabold tracking-[0.18em] text-sky-300 uppercase md:text-[13px]">
                {noche.cerrada ? 'Resultado' : 'Entró'} · {listas} de 5
              </p>
              <CountUp value={total} prefix="Bs. " delay={0.6} className="mt-1 block text-[40px] leading-none font-black tracking-[-0.05em] md:text-[64px]" />
            </div>
            {acceso?.rol === 'admin' && (
              <button
                data-t
                type="button"
                onClick={() => setParte('resumen')}
                className="flex h-14 items-center gap-3 rounded-full bg-sky-50 px-6 text-[16px] font-extrabold text-abyss shadow-[0_18px_40px_-20px_rgb(125_211_252/0.7)] transition-transform active:scale-[0.97]"
              >
                Resumen
                <span className={cn('text-[13px] font-bold', listas === 5 ? 'text-ocean' : 'text-amber-700')}>
                  {listas === 5 ? 'Listo ›' : `Faltan ${5 - listas}`}
                </span>
              </button>
            )}
          </div>
        </Atardecer>
      </div>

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
