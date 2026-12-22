import { buscar, CATEGORIAS } from './catalogo.js'

const redondear = (n) => Math.round(n * 100) / 100

/**
 * Cuentas de Producto de una noche.
 * usos: [{ nombre, cantidad }] (del PDF) · precios: { [nombre del catálogo]: precio }
 * extras: [{ nombre, monto }] (hielo, pago Camel…)
 * Cada fila = cantidad × precio. Sin precio no se inventa: queda marcada.
 */
export function calcularProducto(usos, precios = {}, extras = []) {
  const filas = usos.filter(({ nombre }) => !buscar(nombre)?.aparte).map(({ nombre, cantidad }) => {
    const p = buscar(nombre)
    const nombreFinal = p?.nombre ?? nombre
    const precio = precios[nombreFinal]
    const tienePrecio = typeof precio === 'number' && precio >= 0
    return {
      nombre: nombreFinal,
      categoria: p?.categoria ?? 'Otros',
      nuevo: !p,
      cantidad,
      precio: tienePrecio ? precio : null,
      subtotal: tienePrecio ? redondear(cantidad * precio) : 0,
      sinPrecio: cantidad > 0 && !tienePrecio,
    }
  })
  const orden = (c) => { const i = CATEGORIAS.indexOf(c); return i < 0 ? 99 : i }
  filas.sort((a, b) => orden(a.categoria) - orden(b.categoria))
  const sumaProductos = redondear(filas.reduce((a, f) => a + f.subtotal, 0))
  const sumaExtras = redondear(extras.reduce((a, e) => a + (Number(e.monto) || 0), 0))
  return {
    filas,
    sumaProductos,
    sumaExtras,
    total: redondear(sumaProductos + sumaExtras),
    faltanPrecio: filas.filter((f) => f.sinPrecio).map((f) => f.nombre),
    usados: filas.filter((f) => f.cantidad > 0).length,
  }
}

/**
 * Precios desde la hoja "DETALLE PRODUCTO UTILIZADO" del Excel de la admin:
 * filas [nº, producto, precio, …]. Devuelve { precios, sinCatalogo }.
 */
export function preciosDesdeFilas(filas) {
  const precios = {}
  const sinCatalogo = []
  for (const fila of filas) {
    const nombre = typeof fila[1] === 'string' ? fila[1].trim() : ''
    const precio = typeof fila[2] === 'number' ? fila[2] : Number(fila[2])
    if (!nombre || !Number.isFinite(precio) || precio <= 0) continue
    const p = buscar(nombre)
    if (p) precios[p.nombre] = precio
    else sinCatalogo.push(nombre)
  }
  return { precios, sinCatalogo }
}
