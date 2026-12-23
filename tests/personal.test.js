import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularPagos, totalExtra } from '../src/lib/personal/calculo.js'
import { lineaDeTiempo, hastaMomento, duracion, caminoTrazo } from '../src/lib/personal/firma.js'

test('gasto extra: monto directo (y filas viejas cantidad × precio)', () => {
  assert.equal(totalExtra({ concepto: 'Taxi', monto: '40' }), 40)
  assert.equal(totalExtra({ cantidad: '12', precio: '20' }), 240)
  assert.equal(totalExtra({ precio: '150' }), 150)
  assert.equal(totalExtra({ cantidad: '3', precio: '12,5' }), 37.5)
})

test('total de la planilla y firmas', () => {
  const firma = { trazos: [{ puntos: [{ x: 1, y: 1, p: 0.5, t: 0 }] }] }
  const r = calcularPagos(
    [{ monto: '300', firma }, { monto: '250' }, { monto: '' }],
    [{ concepto: 'Almuerzo', monto: '240', firma }],
  )
  assert.equal(r.totalPersonal, 550)
  assert.equal(r.totalExtras, 240)
  assert.equal(r.total, 790)
  assert.equal(r.filas, 3)
  assert.equal(r.firmadas, 2)
})

test('planilla vacía', () => {
  assert.deepEqual(calcularPagos(), { totalPersonal: 0, totalExtras: 0, total: 0, filas: 0, firmadas: 0 })
})

test('reescribir la firma: quita pausas y corta en el momento', () => {
  const trazos = [
    { lapiz: true, puntos: [{ x: 0, y: 0, p: 0.4, t: 1000 }, { x: 10, y: 5, p: 0.6, t: 1100 }] },
    { lapiz: true, puntos: [{ x: 20, y: 0, p: 0.5, t: 5000 }, { x: 30, y: 9, p: 0.5, t: 5200 }] },
  ]
  const l = lineaDeTiempo(trazos)
  assert.equal(duracion(l), 100 + 90 + 200)
  assert.equal(hastaMomento(l, 50).length, 1)
  assert.equal(hastaMomento(l, 50)[0].puntos.length, 1)
  assert.equal(hastaMomento(l, 150).length, 1)
  assert.equal(hastaMomento(l, 200).length, 2)
  assert.equal(hastaMomento(l, 400).length, 2)
  assert.ok(caminoTrazo(trazos[0]).startsWith('M'))
})
