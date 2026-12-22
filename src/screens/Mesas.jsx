import { useCallback, useMemo, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { clave as claveFecha, MESES } from '@/lib/fechas'
import { AREAS, CUENTAS, cuenta as cuentaDe, nombreMesa } from '@/lib/mesas/catalogo'
import { leerDictado, faltan } from '@/lib/mesas/voz'
import { calcularMesas, ordenar } from '@/lib/mesas/calculo'
import { cargarMesas, guardarMesas } from '@/lib/mesas/guardado'
import { useDictado } from '@/lib/mesas/useDictado'
import Microfono from '@/components/mesas/Microfono'
import EditarMesa from '@/components/mesas/EditarMesa'

let semilla = 0
const nuevoId = () => `${Date.now().toString(36)}${(semilla++).toString(36)}`

/** Parte "Preventa de mesas": se dicta cada mesa y Nox suma por cuenta. */
export default function Mesas({ fecha, onCerrar, onEnviado }) {
  const llave = claveFecha(fecha)
  const scope = useRef(null)
  const guardado = useMemo(() => cargarMesas(llave), [llave])
  const [mesas, setMesas] = useState(guardado?.mesas ?? [])
  const [enviado, setEnviado] = useState(guardado?.enviado ?? false)
  const [texto, setTexto] = useState('')
  const [editar, setEditar] = useState(null)
  const [nuevas, setNuevas] = useState([])
  const [aviso, setAviso] = useState('')

  const r = useMemo(() => calcularMesas(mesas), [mesas])
  const lista = useMemo(() => ordenar(mesas), [mesas])

  const cambiarMesas = (fn) => {
    setMesas((prev) => {
      const sig = fn(prev)
      guardarMesas(llave, { mesas: sig, enviado: false })
      return sig
    })
    setEnviado(false)
  }

  const agregar = useCallback((dicho) => {
    const leidas = leerDictado(dicho).map((m) => ({ ...m, id: nuevoId() }))
    if (!leidas.length) { setAviso(`No entendí: "${dicho}"`); return }
    setAviso('')
    cambiarMesas((prev) => [...prev, ...leidas])
    setNuevas(leidas.map((m) => m.id))
    const incompleta = leidas.find((m) => faltan(m).length)
    if (incompleta) setEditar(incompleta)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [llave])

  const voz = useDictado(agregar)

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.from('[data-capa]', { yPercent: 6, opacity: 0, duration: 0.55, ease: 'expo.out' })
  }, { scope })

  useGSAP(() => {
    if (prefersReducedMotion() || !nuevas.length) return
    nuevas.forEach((id) => {
      const el = scope.current.querySelector(`[data-mesa="${id}"]`)
      if (!el) return
      el.scrollIntoView({ block: 'nearest' })
      gsap.fromTo(el, { backgroundColor: 'rgba(56,189,248,0.28)', x: -12 }, { backgroundColor: 'rgba(56,189,248,0)', x: 0, duration: 1.1, ease: 'expo.out', clearProps: 'backgroundColor' })
    })
  }, { scope, dependencies: [nuevas] })

  const enviarTexto = (e) => {
    e.preventDefault()
    if (!texto.trim()) return
    agregar(texto.trim())
    setTexto('')
  }

  const enviar = () => { setEnviado(true); guardarMesas(llave, { mesas, enviado: true }); onEnviado?.() }
  const guardarMesa = (m) => { cambiarMesas((prev) => prev.map((x) => (x.id === m.id ? m : x))); setEditar(null) }
  const borrarMesa = (id) => { cambiarMesas((prev) => prev.filter((x) => x.id !== id)); setEditar(null) }

  const porArea = AREAS.map((a) => ({ ...a, filas: lista.filter((m) => m.area === a.id) })).filter((a) => a.filas.length)
  const sinArea = lista.filter((m) => !m.area)
  const repetidas = new Set(
    lista.filter((m, i) => m.area && m.numero && lista.findIndex((x) => x.area === m.area && x.numero === m.numero) !== i).map((m) => `${m.area}${m.numero}`),
  )

  return (
    <div ref={scope} className="fixed inset-0 z-[60] flex flex-col bg-[linear-gradient(165deg,#12406a,#0b2c4c_40%,#08192d_75%,#061221)]">
      <div data-capa className="mx-auto flex min-h-0 w-full max-w-[900px] flex-1 flex-col px-4 pt-[max(14px,env(safe-area-inset-top))] md:px-8 md:pt-6">
        <div className="flex shrink-0 items-center justify-between gap-3 text-white">
          <button type="button" onClick={onCerrar} className="h-11 text-[16px] font-bold text-white/90">‹ Sábado {fecha.getDate()} {MESES[fecha.getMonth()].slice(0, 3)}</button>
          {mesas.length > 0 && (
            <button type="button" onClick={enviar} disabled={enviado}
              className={cn('h-11 rounded-[14px] px-4 text-[15px] font-black', enviado ? 'bg-white/10 text-sky-soft ring-1 ring-white/15' : 'bg-sky text-abyss')}>
              {enviado ? '✓ Enviado' : 'Enviar'}
            </button>
          )}
        </div>

        <div className="mt-2 flex shrink-0 items-end justify-between gap-3 text-white">
          <div>
            <p className="text-[13px] font-extrabold tracking-[0.12em] text-sky-soft">PREVENTA DE MESAS</p>
            <p className="text-[40px] leading-none font-black tracking-[-0.05em] tabular md:text-[56px]">{bs(r.total)}</p>
          </div>
          <p className="pb-1 text-right text-[13px] font-semibold text-white/70">{r.mesas} {r.mesas === 1 ? 'mesa' : 'mesas'}</p>
        </div>

        <div className="mt-3 grid shrink-0 grid-cols-3 gap-2">
          {CUENTAS.map((c) => (
            <div key={c.id} className="rounded-[16px] bg-white/[0.06] px-3 py-2 ring-1 ring-white/10">
              <p className="truncate text-[11px] font-extrabold tracking-[0.06em] text-sky-soft/70 uppercase"><span className="sm:hidden">{c.corto}</span><span className="hidden sm:inline">{c.nombre}</span></p>
              <p className="text-[16px] font-black text-white tabular md:text-[20px]">{bs(r.porCuenta[c.id] ?? 0)}</p>
            </div>
          ))}
        </div>
        {r.pachamama > 0 && (
          <div className="mt-2 shrink-0 rounded-[16px] bg-sky/10 px-3 py-2 text-[13px] font-semibold text-sky-soft ring-1 ring-sky/30 md:text-[14px]">
            Pachamama {bs(r.pachamama)} · <b className="text-white">50% MAMA {bs(r.mama)}</b>
            {r.aMama > 0 && <span className="block text-white/70 sm:inline"> · Sunset pasa {bs(r.aMama)} a MAMA</span>}
            {r.aSunset > 0 && <span className="block text-white/70 sm:inline"> · vuelve {bs(r.aSunset)} a Sunset</span>}
          </div>
        )}

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto pb-3" data-lenis-prevent>
          {!mesas.length && (
            <div className="grid h-full min-h-[220px] place-items-center rounded-[24px] border border-dashed border-white/20 p-6 text-center text-white">
              <div>
                <p className="text-[20px] font-black tracking-[-0.02em]">Toca el micrófono y di</p>
                <p className="mt-2 text-[16px] font-semibold text-sky-soft">“Pacha 2, 980, Pacha Sunset, José Benito”</p>
              </div>
            </div>
          )}

          {[...porArea, ...(sinArea.length ? [{ id: 'sin', nombre: 'Sin mesa', filas: sinArea }] : [])].map((a) => (
            <section key={a.id} className="mb-3 overflow-hidden rounded-[22px] bg-white/[0.06] ring-1 ring-white/10">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                <span className="text-[12px] font-extrabold tracking-[0.08em] text-sky-soft/80 uppercase">{a.nombre}</span>
                <span className="text-[14px] font-black text-sky-soft tabular">{bs(a.filas.reduce((s, m) => s + (Number(m.monto) || 0), 0))}</span>
              </div>
              {a.filas.map((m) => {
                const falta = faltan(m)
                const rep = repetidas.has(`${m.area}${m.numero}`)
                return (
                  <button key={m.id} type="button" data-mesa={m.id} onClick={() => setEditar(m)}
                    className="grid min-h-[60px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-white/[0.06] px-4 py-2.5 text-left text-white last:border-0">
                    <span className="min-w-0">
                      <span className="block text-[16px] font-black tracking-[-0.01em] md:text-[18px]">
                        {m.area ? nombreMesa(m) : '¿Mesa?'}
                        {m.pm && <span className="ml-2 rounded-full bg-sky/20 px-2 py-0.5 align-middle text-[11px] font-extrabold text-sky-soft">PACHAMAMA</span>}
                        {rep && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 align-middle text-[11px] font-extrabold text-white/80">2° PAGO</span>}
                      </span>
                      <span className={cn('block truncate text-[14px] font-semibold', m.cliente ? 'text-white/70' : 'text-warn')}>{m.cliente || 'Falta nombre'}</span>
                    </span>
                    <span className="text-right">
                      <span className={cn('block text-[18px] font-black tabular md:text-[20px]', m.monto ? 'text-white' : 'text-warn')}>{m.monto ? bs(m.monto) : 'Falta'}</span>
                      <span className="block text-[12px] font-bold text-sky-soft/80">{cuentaDe(m.cuenta || 'ps').nombre}{falta.length > 0 && m.monto ? ' · !' : ''}</span>
                    </span>
                  </button>
                )
              })}
            </section>
          ))}
        </div>

        <div className="shrink-0 pt-1 pb-[max(14px,env(safe-area-inset-bottom))]">
          {(voz.escuchando || voz.error || aviso) && (
            <p className={cn('mb-2 rounded-[14px] px-4 py-2.5 text-[15px] font-semibold', voz.escuchando ? 'bg-white/10 text-white' : 'bg-warn/15 text-warn')}>
              {voz.escuchando ? (voz.parcial || <span className="text-sky-soft">Escuchando… habla ahora</span>) : voz.error || aviso}
            </p>
          )}
          <form onSubmit={enviarTexto} className="flex items-center gap-3">
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              enterKeyHint="send"
              placeholder="Pacha 2 980 Sunset José"
              className="h-14 min-w-0 flex-1 rounded-[18px] bg-white/10 px-4 text-[17px] font-semibold text-white ring-1 ring-white/15 placeholder:text-white/35 focus:ring-sky"
            />
            {texto.trim() ? (
              <button type="submit" className="h-14 shrink-0 rounded-[18px] bg-sky px-5 text-[17px] font-black text-abyss">Añadir</button>
            ) : (
              <Microfono escuchando={voz.escuchando} onClick={voz.escuchando ? voz.parar : voz.empezar} />
            )}
          </form>
        </div>
      </div>

      {editar && (
        <EditarMesa key={editar.id} mesa={editar} onGuardar={guardarMesa} onBorrar={() => borrarMesa(editar.id)} onCerrar={() => setEditar(null)} />
      )}
    </div>
  )
}
