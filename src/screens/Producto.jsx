import { useMemo, useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { cn } from '@/lib/cn'
import { bs } from '@/lib/formato'
import { clave as claveFecha, MESES } from '@/lib/fechas'
import { leerPdfUso } from '@/lib/producto/leer'
import { calcularProducto } from '@/lib/producto/calculo'
import { cargarPrecios, guardarPrecios, cargarProductoNoche, guardarProductoNoche } from '@/lib/producto/guardado'
import SubirPdf from '@/components/producto/SubirPdf'
import Precios from '@/components/producto/Precios'

const EXTRAS_BASE = [{ nombre: 'Hielo', monto: '' }, { nombre: 'Pago Camel', monto: '' }]

/** Parte "Producto" de un sábado: subir el PDF de uso y Nox hace las cuentas. */
export default function Producto({ fecha, onCerrar, onEnviado }) {
  const llave = claveFecha(fecha)
  const scope = useRef(null)
  const guardado = useMemo(() => cargarProductoNoche(llave), [llave])
  const [usos, setUsos] = useState(guardado?.usos ?? null)
  const [fechaPdf, setFechaPdf] = useState(guardado?.fechaPdf ?? null)
  const [extras, setExtras] = useState(guardado?.extras ?? EXTRAS_BASE)
  const [enviado, setEnviado] = useState(guardado?.enviado ?? false)
  const [precios, setPrecios] = useState(cargarPrecios)
  const [verTodos, setVerTodos] = useState(false)
  const [abrirPrecios, setAbrirPrecios] = useState(false)
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState('')

  const r = useMemo(() => (usos ? calcularProducto(usos, precios, extras) : null), [usos, precios, extras])

  const guardar = (cambios) => guardarProductoNoche(llave, { usos, fechaPdf, extras, enviado, ...cambios })

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.from('[data-capa]', { yPercent: 6, opacity: 0, duration: 0.55, ease: 'expo.out' })
  }, { scope })

  useGSAP(() => {
    if (prefersReducedMotion() || !usos) return
    gsap.from('[data-fila]', { y: 16, opacity: 0, duration: 0.5, stagger: 0.02, ease: 'expo.out' })
  }, { scope, dependencies: [usos, verTodos] })

  const subir = async (archivo) => {
    setLeyendo(true); setError('')
    try {
      const leido = await leerPdfUso(archivo)
      if (!leido.usos.length) { setError('No encontré productos en ese PDF'); return }
      setUsos(leido.usos); setFechaPdf(leido.fecha); setEnviado(false)
      guardar({ usos: leido.usos, fechaPdf: leido.fecha, enviado: false })
    } catch {
      setError('No pude leer el PDF')
    } finally {
      setLeyendo(false)
    }
  }

  const cambiarPrecios = (p) => { setPrecios(p); guardarPrecios(p) }
  const cambiarPrecio = (nombre, valor) => {
    const n = Number(String(valor).replace(',', '.'))
    if (valor === '' || !Number.isFinite(n)) return
    cambiarPrecios({ ...precios, [nombre]: n })
  }
  const cambiarExtra = (i, monto) => {
    const nuevos = extras.map((e, k) => (k === i ? { ...e, monto } : e))
    setExtras(nuevos); guardar({ extras: nuevos })
  }
  const enviar = () => { setEnviado(true); guardar({ enviado: true }); onEnviado?.() }
  const otroPdf = () => { setUsos(null); setEnviado(false); guardar({ usos: null, enviado: false }) }

  const filas = r ? r.filas.filter((f) => verTodos || f.cantidad > 0) : []
  const grupos = filas.reduce((g, f) => { (g[f.categoria] ??= []).push(f); return g }, {})
  const fechaTexto = fechaPdf ? `${Number(fechaPdf.slice(8))}/${Number(fechaPdf.slice(5, 7))}` : null

  return (
    <div ref={scope} className="fixed inset-0 z-[60] flex flex-col bg-[linear-gradient(165deg,#12406a,#0b2c4c_40%,#08192d_75%,#061221)]">
      <div data-capa className="mx-auto flex min-h-0 w-full max-w-[900px] flex-1 flex-col px-4 pt-[max(14px,env(safe-area-inset-top))] md:px-8 md:pt-6">
        <div className="flex shrink-0 items-center justify-between gap-3 text-white">
          <button type="button" onClick={onCerrar} className="h-11 text-[16px] font-bold text-white/90">‹ Sábado {fecha.getDate()} {MESES[fecha.getMonth()].slice(0, 3)}</button>
          <button type="button" onClick={() => setAbrirPrecios(true)} className="h-11 rounded-[14px] bg-white/12 px-4 text-[15px] font-bold ring-1 ring-white/20">Precios</button>
        </div>

        <div className="mt-2 flex shrink-0 items-end justify-between gap-3 text-white">
          <div>
            <p className="text-[13px] font-extrabold tracking-[0.12em] text-sky-soft">PRODUCTO USADO</p>
            <p className="text-[40px] leading-none font-black tracking-[-0.05em] tabular md:text-[56px]">{r ? bs(r.total) : 'Bs. 0'}</p>
          </div>
          {r && (
            <p className="pb-1 text-right text-[13px] font-semibold text-white/70">
              {r.usados} usados{fechaTexto && <><br />PDF del {fechaTexto}</>}
            </p>
          )}
        </div>

        <div className="mt-4 min-h-0 flex-1 overflow-y-auto pb-4" data-lenis-prevent>
          {!usos && <SubirPdf onArchivo={subir} leyendo={leyendo} error={error} />}

          {r && (
            <>
              {r.faltanPrecio.length > 0 && (
                <button type="button" onClick={() => setAbrirPrecios(true)} className="mb-3 flex w-full items-center justify-between gap-3 rounded-[18px] bg-warn px-4 py-3 text-left text-abyss">
                  <span className="text-[15px] font-black">Faltan {r.faltanPrecio.length} precios</span>
                  <span className="truncate text-[13px] font-semibold">{r.faltanPrecio.slice(0, 3).join(', ')}{r.faltanPrecio.length > 3 ? '…' : ''}</span>
                </button>
              )}

              <div className="rounded-[24px] bg-white p-2 shadow-[0_24px_50px_-30px_rgb(0_0_0/0.8)]">
                {Object.entries(grupos).map(([cat, lista]) => (
                  <div key={cat}>
                    <p className="px-3 pt-3 pb-1 text-[12px] font-extrabold tracking-[0.06em] text-ocean uppercase">{cat}</p>
                    {lista.map((f) => (
                      <div key={f.nombre} data-fila className={cn('flex items-center gap-3 rounded-[14px] px-3 py-2', f.sinPrecio && 'bg-warn/10')}>
                        <span className="w-10 shrink-0 text-right text-[20px] font-black tabular">{f.cantidad}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-bold">{f.nombre}</span>
                          {f.precio != null
                            ? <span className="text-[12px] font-semibold text-mute tabular">× {bs(f.precio)}</span>
                            : f.cantidad > 0 && (
                              <input
                                inputMode="decimal"
                                placeholder="Precio"
                                onBlur={(e) => cambiarPrecio(f.nombre, e.target.value)}
                                className="mt-0.5 h-9 w-28 rounded-[10px] border border-warn/60 bg-white px-2 text-[14px] font-bold"
                              />
                            )}
                        </span>
                        <span className={cn('shrink-0 text-[16px] font-black tabular', f.cantidad === 0 && 'text-mute')}>{f.precio != null ? bs(f.subtotal) : '—'}</span>
                      </div>
                    ))}
                  </div>
                ))}

                <p className="px-3 pt-4 pb-1 text-[12px] font-extrabold tracking-[0.06em] text-ocean uppercase">Otros pagos</p>
                {extras.map((e, i) => (
                  <label key={e.nombre} className="flex items-center gap-3 px-3 py-1.5">
                    <span className="flex-1 text-[15px] font-bold">{e.nombre}</span>
                    <span className="text-mute">Bs.</span>
                    <input
                      inputMode="decimal"
                      value={e.monto}
                      onChange={(ev) => cambiarExtra(i, ev.target.value.replace(',', '.'))}
                      className="h-11 w-28 rounded-[12px] border border-line bg-paper px-3 text-right font-bold tabular"
                    />
                  </label>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => setVerTodos((v) => !v)} className="h-11 rounded-[14px] bg-white/10 px-4 text-[14px] font-bold text-white ring-1 ring-white/15">
                  {verTodos ? 'Solo los usados' : 'Ver todos'}
                </button>
                <button type="button" onClick={otroPdf} className="h-11 rounded-[14px] bg-white/10 px-4 text-[14px] font-bold text-white ring-1 ring-white/15">Subir otro PDF</button>
              </div>
            </>
          )}
        </div>

        {r && (
          <div className="shrink-0 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={enviar}
              disabled={enviado}
              className={cn(
                'h-14 w-full rounded-[18px] text-[18px] font-black transition-transform active:scale-[0.99]',
                enviado ? 'bg-white/10 text-sky-soft ring-1 ring-white/15' : 'bg-sky text-abyss shadow-[0_16px_30px_-14px_rgb(56_189_248/0.9)]',
              )}
            >
              {enviado ? '✓ Enviado' : `Enviar · ${bs(r.total)}`}
            </button>
          </div>
        )}
      </div>

      {abrirPrecios && (
        <Precios precios={precios} onCambiar={cambiarPrecios} onCerrar={() => setAbrirPrecios(false)} resaltar={r?.faltanPrecio ?? []} />
      )}
    </div>
  )
}
