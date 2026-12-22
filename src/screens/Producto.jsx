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
import { preciosDesdeExcel, esExcel, esPdf } from '@/lib/producto/excel'

const EXTRAS_BASE = [{ nombre: 'Pago hielo', monto: '' }, { nombre: 'Pago Camel', monto: '' }]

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
  const excelInput = useRef(null)

  const hayPrecios = Object.keys(precios).length > 0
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

  const [aviso, setAviso] = useState('')

  const subir = async (archivos) => {
    setLeyendo(true); setError(''); setAviso('')
    try {
      const excel = archivos.find(esExcel)
      if (excel) {
        const nuevos = await preciosDesdeExcel(excel)
        cambiarPrecios({ ...precios, ...nuevos })
        setAviso(`${Object.keys(nuevos).length} precios del Excel`)
      }
      const pdf = archivos.find(esPdf)
      if (pdf) {
        const leido = await leerPdfUso(pdf)
        if (!leido.usos.length) { setError('No encontré productos en ese PDF'); return }
        setUsos(leido.usos); setFechaPdf(leido.fecha); setEnviado(false)
        guardar({ usos: leido.usos, fechaPdf: leido.fecha, enviado: false })
      }
      if (!excel && !pdf) setError('Sube un PDF o un Excel')
    } catch (e) {
      setError(e.message?.startsWith('No encontré') ? e.message : 'No pude leer el archivo')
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
  const fechaTexto = fechaPdf ? `${Number(fechaPdf.slice(8))}/${Number(fechaPdf.slice(5, 7))}` : null

  return (
    <div ref={scope} className="fixed inset-0 z-[60] flex flex-col bg-[linear-gradient(165deg,#12406a,#0b2c4c_40%,#08192d_75%,#061221)]">
      <div data-capa className="mx-auto flex min-h-0 w-full max-w-[900px] flex-1 flex-col px-4 pt-[max(14px,env(safe-area-inset-top))] md:px-8 md:pt-6">
        <div className="flex shrink-0 items-center justify-between gap-3 text-white">
          <button type="button" onClick={onCerrar} className="h-11 text-[16px] font-bold text-white/90">‹ Sábado {fecha.getDate()} {MESES[fecha.getMonth()].slice(0, 3)}</button>
          <button type="button" onClick={() => setAbrirPrecios(true)} className="h-11 rounded-[14px] bg-white/10 px-4 text-[15px] font-bold ring-1 ring-white/15">Editar precios</button>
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
          {!usos && <SubirPdf onArchivos={subir} leyendo={leyendo} error={error} pideExcel={!hayPrecios} />}

          {r && (
            <>
              {(!hayPrecios || aviso || error) && (
                <div className="mb-3 flex flex-wrap items-center gap-2 text-[14px] font-semibold">
                  {!hayPrecios && (
                    <button type="button" onClick={() => excelInput.current?.click()} className="h-11 rounded-[14px] bg-sky px-4 font-black text-abyss">
                      Sube tu Excel para los precios
                    </button>
                  )}
                  {aviso && <span className="text-sky-soft">✓ {aviso}</span>}
                  {error && <span className="text-warn">{error}</span>}
                </div>
              )}

              <div className="overflow-hidden rounded-[22px] bg-white/[0.06] ring-1 ring-white/10">
                <div className="grid grid-cols-[1fr_auto_auto] gap-3 border-b border-white/10 px-4 py-2.5 text-[11px] font-extrabold tracking-[0.08em] text-sky-soft/70 uppercase">
                  <span>Producto</span><span className="w-20 text-right md:w-28">Precio</span><span className="w-24 text-right md:w-32">Costo real</span>
                </div>
                {filas.map((f) => (
                  <div key={f.nombre} data-fila className={cn('grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-white/[0.06] px-4 py-2.5 text-white last:border-0', f.cantidad === 0 && 'opacity-45')}>
                    <span className="min-w-0">
                      <span className="block text-[15px] leading-tight font-bold break-words md:text-[16px]">{f.nombre}</span>
                      <span className="text-[12px] font-semibold text-sky-soft/70 tabular">{f.cantidad} {f.cantidad === 1 ? 'unidad' : 'unidades'}</span>
                    </span>
                    <span className="w-20 text-right text-[14px] font-semibold text-white/75 tabular md:w-28 md:text-[15px]">
                      {f.precio != null ? bs(f.precio) : f.cantidad > 0 ? (
                        <input
                          inputMode="decimal"
                          placeholder="Precio"
                          onBlur={(e) => cambiarPrecio(f.nombre, e.target.value)}
                          className="h-10 w-full rounded-[10px] bg-white/10 px-2 text-right font-bold text-white ring-1 ring-warn/70 placeholder:text-warn/80"
                        />
                      ) : '—'}
                    </span>
                    <span className="w-24 text-right text-[16px] font-black text-sky-soft tabular md:w-32 md:text-[17px]">{f.precio != null ? bs(f.subtotal) : '—'}</span>
                  </div>
                ))}
                {extras.map((e, i) => (
                  <label key={e.nombre} className="grid grid-cols-[1fr_auto] items-center gap-3 border-t border-white/10 px-4 py-2 text-white">
                    <span className="text-[15px] font-bold">{e.nombre}</span>
                    <input
                      inputMode="decimal"
                      placeholder="Bs."
                      value={e.monto}
                      onChange={(ev) => cambiarExtra(i, ev.target.value.replace(',', '.'))}
                      className="h-11 w-24 rounded-[12px] bg-white/10 px-3 text-right font-black text-sky-soft ring-1 ring-white/15 tabular md:w-32"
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
          <input ref={excelInput} type="file" accept=".xlsx" className="hidden" onChange={(e) => { subir([...e.target.files]); e.target.value = '' }} />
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
