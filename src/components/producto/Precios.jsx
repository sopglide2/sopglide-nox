import { useRef, useState } from 'react'
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap'
import { CATALOGO, CATEGORIAS } from '@/lib/producto/catalogo'
import { preciosDesdeFilas } from '@/lib/producto/calculo'

/** Lista de precios de cada producto. Se puede cargar desde el Excel de la admin. */
export default function Precios({ precios, onCambiar, onCerrar, resaltar = [] }) {
  const scope = useRef(null)
  const input = useRef(null)
  const [aviso, setAviso] = useState('')

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.from('[data-hoja]', { yPercent: 100, duration: 0.6, ease: 'expo.out' })
    gsap.from('[data-velo]', { opacity: 0, duration: 0.3 })
  }, { scope })

  const cargarExcel = async (archivo) => {
    if (!archivo) return
    setAviso('Leyendo…')
    try {
      const { default: leerExcel } = await import('read-excel-file/browser')
      // Devuelve todas las hojas: [{ sheet, data }]. Buscamos "Detalle producto".
      const hojas = await leerExcel(archivo)
      const hoja = hojas.find?.((h) => /detalle\s+producto/i.test(h.sheet))?.data
      if (!hoja) { setAviso('No encontré la hoja "Detalle producto"'); return }
      const { precios: nuevos } = preciosDesdeFilas(hoja)
      const n = Object.keys(nuevos).length
      onCambiar({ ...precios, ...nuevos })
      setAviso(n ? `${n} precios cargados` : 'No encontré precios')
    } catch {
      setAviso('No pude leer el Excel')
    }
  }

  const cambiar = (nombre, valor) => {
    const n = valor === '' ? undefined : Number(String(valor).replace(',', '.'))
    const copia = { ...precios }
    if (n === undefined || !Number.isFinite(n)) delete copia[nombre]
    else copia[nombre] = n
    onCambiar(copia)
  }

  return (
    <div ref={scope} className="fixed inset-0 z-[70] flex items-end justify-center md:items-center">
      <div data-velo className="absolute inset-0 bg-abyss/60" onClick={onCerrar} />
      <div data-hoja className="relative flex max-h-[88dvh] w-full max-w-[640px] flex-col overflow-hidden rounded-t-[28px] bg-white md:rounded-[28px]">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <p className="text-[22px] font-black tracking-[-0.03em]">Precios</p>
          <button type="button" onClick={onCerrar} className="h-11 rounded-[14px] bg-abyss px-4 text-[15px] font-bold text-white">Listo</button>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-5 pt-4">
          <button type="button" onClick={() => input.current?.click()} className="h-11 rounded-[14px] border border-line bg-sky/10 px-4 text-[15px] font-bold text-ocean">
            Cargar del Excel
          </button>
          {aviso && <span className="text-[14px] font-semibold text-mute">{aviso}</span>}
          <input ref={input} type="file" accept=".xlsx" className="hidden" onChange={(e) => { cargarExcel(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        <div className="mt-2 overflow-y-auto px-5 pb-6" data-lenis-prevent>
          {CATEGORIAS.map((cat) => (
            <div key={cat}>
              <p className="mt-4 mb-1 text-[12px] font-extrabold tracking-[0.06em] text-ocean uppercase">{cat}</p>
              {CATALOGO.filter((p) => p.categoria === cat).map((p) => (
                <label key={p.nombre + (precios[p.nombre] ?? "")} className="flex items-center justify-between gap-3 border-b border-line py-1.5">
                  <span className={resaltar.includes(p.nombre) ? 'font-bold text-warn' : 'font-semibold'}>{p.nombre}</span>
                  <span className="flex items-center gap-1 text-mute">
                    Bs.
                    <input
                      inputMode="decimal"
                      defaultValue={precios[p.nombre] ?? ''}
                      onBlur={(e) => cambiar(p.nombre, e.target.value)}
                      className="h-11 w-24 rounded-[12px] border border-line bg-paper px-3 text-right font-bold text-ink tabular"
                    />
                  </span>
                </label>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
