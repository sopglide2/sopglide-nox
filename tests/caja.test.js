import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularCaja } from '../src/lib/caja/calculo.js'

test('caja del 12/09 cuadra con el Excel', () => {
  const r = calcularCaja({ efectivo: '11629', tarjeta: '8765', qr: '22785', cover: '5600', guardarropia: '465' })
  assert.equal(r.total, 49244)
  assert.equal(r.efectivo, 17694) // efectivo entregado a la admin
  assert.equal(r.tarjeta, 8765)
  assert.equal(r.qr, 22785)
  assert.equal(r.cargados, 5)
})

test('caja vacía', () => {
  assert.deepEqual(calcularCaja({}), { total: 0, efectivo: 0, tarjeta: 0, qr: 0, cargados: 0 })
})

test('cover pagado por QR va a la cuenta, no al efectivo', () => {
  const r = calcularCaja({ efectivo: '1000', cover: '500', coverQr: '200' })
  assert.equal(r.total, 1500)
  assert.equal(r.efectivo, 1300)
  assert.equal(r.qr, 200)
})
