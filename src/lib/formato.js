/** Monto como "Bs. 1.300" (es-BO). Con decimales solo si los tiene. */
export function bs(n) {
  const tieneDec = Math.round(n * 100) % 100 !== 0
  return 'Bs. ' + n.toLocaleString('es-BO', {
    minimumFractionDigits: tieneDec ? 2 : 0,
    maximumFractionDigits: 2,
  })
}
