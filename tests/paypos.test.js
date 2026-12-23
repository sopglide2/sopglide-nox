import { test } from 'node:test'
import assert from 'node:assert/strict'
import { montosDeCierre, sumarCierres, montosParaCaja } from '../src/lib/caja/paypos.js'
import { calcularCaja } from '../src/lib/caja/calculo.js'

// Igual que lo que manda PayPos en pos_cerrar_cajas_centralizado (detalle de cada caja)
const caja1 = {
  cortes: [{ corte: 200, cantidad: 10 }, { corte: 100, cantidad: 5 }, { corte: 10, cantidad: 3 }],
  qr_caja: [150, 80], qr_meseros: [40],
  tarjeta_caja: 300, tarjeta_meseros: [120, 0],
  extras: { guardarropia: 90, qr_barra: 60, cover_efectivo: 400, cover_qr: 100 },
}
const caja2 = {
  cortes: [{ corte: 50, cantidad: 4 }],
  qr_caja: [], qr_meseros: [], tarjeta_caja: 0, tarjeta_meseros: [],
  extras: { guardarropia: 0, qr_barra: 0, cover_efectivo: 0, cover_qr: 0 },
}

test('montos de una caja', () => {
  assert.deepEqual(montosDeCierre(caja1), {
    efectivo: 2530, tarjeta: 420, qr: 330, cover: 500, coverQr: 100, guardarropia: 90,
  })
})

test('suma todas las cajas de la noche', () => {
  const s = sumarCierres([{ detalle: caja1 }, { resumen: { detalle: caja2 } }])
  assert.equal(s.cajas, 2)
  assert.equal(s.efectivo, 2730)
  assert.equal(s.qr, 330)
})

test('sin cierres = null', () => {
  assert.equal(sumarCierres([]), null)
})

test('la caja de Nox cuadra con la rendición total de PayPos', () => {
  const s = sumarCierres([{ detalle: caja1 }, { detalle: caja2 }])
  const r = calcularCaja(montosParaCaja(s))
  // RENDICIÓN TOTAL = efectivo + QR + tarjetas + extras
  assert.equal(r.total, 2730 + 330 + 420 + 90 + 500)
  assert.equal(r.qr, 330 + 100) // cover QR va a la cuenta
  assert.equal(r.efectivo, 2730 + 400 + 90)
})

test('datos raros no rompen', () => {
  assert.deepEqual(montosDeCierre({}), { efectivo: 0, tarjeta: 0, qr: 0, cover: 0, coverQr: 0, guardarropia: 0 })
})

test('PayPos llena la caja pero respeta lo corregido a mano', async () => {
  const { mezclarConPaypos } = await import('../src/lib/caja/paypos.js')
  const s = sumarCierres([{ detalle: caja2 }]) // efectivo 200, sin cover ni guardarropía
  // cover escrito a mano y PayPos trae 0 → se queda; tarjeta corregida → se queda
  const m = mezclarConPaypos({ cover: '5600', guardarropia: '465', tarjeta: '999' }, ['tarjeta'], s)
  assert.equal(m.efectivo, '200')
  assert.equal(m.cover, '5600')
  assert.equal(m.guardarropia, '465')
  assert.equal(m.tarjeta, '999')
  assert.equal(m.coverQr, undefined)
  // si PayPos sí trae cover, entra
  const m2 = mezclarConPaypos({}, [], sumarCierres([{ detalle: caja1 }]))
  assert.equal(m2.cover, '500')
  assert.equal(m2.coverQr, '100')
})
