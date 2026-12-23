// Trazo de tinta de la firma: más grueso o fino según la presión del
// Apple Pencil (con el dedo, según la velocidad). Se guarda cada punto con
// su tiempo para poder "reescribir" la firma con la animación.
import { getStroke } from 'perfect-freehand'

export const ANCHO = 600
export const ALTO = 250

// Afinado para que se vea como tinta de pluma fina (estilo firma en Procreate):
// trazo delgado, más grueso al apretar, puntas que se afinan y curvas suaves.
const OPCIONES = { size: 2.6, thinning: 0.75, smoothing: 0.68, streamline: 0.5, easing: (t) => Math.sin((t * Math.PI) / 2), start: { taper: 26, cap: true }, end: { taper: 34, cap: true } }

/** Contorno de un trazo como "d" de un <path> SVG. */
export function caminoTrazo(trazo, grosor = 1) {
  const pts = trazo.puntos
  if (!pts.length) return ''
  const pen = trazo.lapiz
  const contorno = getStroke(pts.map((p) => [p.x, p.y, pen ? p.p : 0.5]), { ...OPCIONES, size: OPCIONES.size * grosor, simulatePressure: !pen, last: trazo.listo !== false })
  if (contorno.length < 2) return ''
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  let d = `M${contorno[0][0].toFixed(1)},${contorno[0][1].toFixed(1)}Q`
  for (let i = 0; i < contorno.length; i++) {
    const a = contorno[i]
    const b = contorno[(i + 1) % contorno.length]
    const c = m(a, b)
    d += `${a[0].toFixed(1)},${a[1].toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)} `
  }
  return d + 'Z'
}

/** Duración "real" de la firma en ms, sin las pausas largas entre trazos. */
export function lineaDeTiempo(trazos) {
  let reloj = 0
  return trazos.map((t) => {
    const t0 = t.puntos[0]?.t ?? 0
    const pts = t.puntos.map((p) => ({ ...p, r: reloj + (p.t - t0) }))
    reloj = (pts.at(-1)?.r ?? reloj) + 90 // pausa corta al levantar el lápiz
    return { ...t, puntos: pts }
  })
}

/** Lo escrito hasta el momento `ms` (para la animación de reescritura). */
export function hastaMomento(linea, ms) {
  const out = []
  for (const t of linea) {
    if (!t.puntos.length || t.puntos[0].r > ms) break
    const pts = t.puntos.filter((p) => p.r <= ms)
    out.push({ ...t, puntos: pts, listo: pts.length === t.puntos.length })
  }
  return out
}

export const duracion = (linea) => linea.at(-1)?.puntos.at(-1)?.r ?? 0
