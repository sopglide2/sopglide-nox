import { preciosDesdeFilas } from './calculo.js'

/** Lee el Excel de la admin y saca los precios de la hoja "Detalle producto". */
export async function preciosDesdeExcel(archivo) {
  const { default: leerExcel } = await import('read-excel-file/browser')
  // Devuelve todas las hojas: [{ sheet, data }].
  const hojas = await leerExcel(archivo)
  const hoja = hojas.find?.((h) => /detalle\s+producto/i.test(h.sheet))?.data
  if (!hoja) throw new Error('No encontré la hoja "Detalle producto"')
  return preciosDesdeFilas(hoja).precios
}

export const esExcel = (f) => /\.xlsx$/i.test(f.name) || f.type.includes('spreadsheetml')
export const esPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
