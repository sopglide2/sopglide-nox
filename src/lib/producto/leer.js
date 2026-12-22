// Leer el PDF "USO TOTAL" que sale del PayPos: Producto | Cantidad.
// Todo en el navegador (pdf.js), sin IA y sin escribir nada a mano.

/**
 * De líneas de texto a usos. Cada línea útil termina en un número entero
 * (la cantidad); lo de antes es el nombre. Títulos y encabezados se saltan.
 */
export function usosDesdeLineas(lineas) {
  const usos = []
  let fecha = null
  for (const cruda of lineas) {
    const linea = cruda.replace(/\s+/g, ' ').trim()
    const f = linea.match(/Fecha:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/i)
    if (f) { fecha = `${f[3]}-${f[2].padStart(2, '0')}-${f[1].padStart(2, '0')}`; continue }
    const m = linea.match(/^(.*\D)\s+(\d+)$/)
    if (!m) continue
    const nombre = m[1].trim()
    if (!nombre || /^producto$/i.test(nombre)) continue
    usos.push({ nombre, cantidad: Number(m[2]) })
  }
  return { fecha, usos }
}

/** Arma líneas con los trozos de texto de una página (misma altura = misma línea). */
export function lineasDesdeTrozos(trozos) {
  const filas = []
  for (const t of trozos) {
    if (!t.str || !t.str.trim()) continue
    const y = t.transform[5]
    let fila = filas.find((f) => Math.abs(f.y - y) < 3)
    if (!fila) { fila = { y, trozos: [] }; filas.push(fila) }
    fila.trozos.push({ x: t.transform[4], str: t.str })
  }
  return filas
    .sort((a, b) => b.y - a.y)
    .map((f) => f.trozos.sort((a, b) => a.x - b.x).map((t) => t.str).join(' '))
}

/** Lee el archivo PDF y devuelve { fecha, usos }. */
export async function leerPdfUso(archivo) {
  const pdfjs = await import('pdfjs-dist')
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) }).promise
  const lineas = []
  for (let i = 1; i <= doc.numPages; i++) {
    const pagina = await doc.getPage(i)
    const { items } = await pagina.getTextContent()
    lineas.push(...lineasDesdeTrozos(items))
  }
  return usosDesdeLineas(lineas)
}
