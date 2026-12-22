import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularMesas, estado, diferencia, pagado, faltan, migrar, comboPorMonto } from '../src/lib/mesas/calculo.js'

// Nombres inventados: los clientes reales no van en el repositorio.
const M = (area, numero, combo, pagos, resto = null, cliente = 'Ana') => ({ area, numero, combo, cliente, pagos, resto })

test('estado de cada mesa', () => {
  assert.equal(estado(undefined), 'libre')
  assert.equal(estado(M('pacha', 1, 'cumple', [])), 'libre')
  assert.equal(estado(M('pacha', 2, 'cumple', [{ monto: 980, cuenta: 'ps' }])), 'pagada')
  assert.equal(estado(M('pacha', 3, 'cumple', [{ monto: 880, cuenta: 'ps' }])), 'falta')
  assert.equal(estado(M('pacha', 3, 'cumple', [{ monto: 880, cuenta: 'ps' }], 'comision')), 'comision')
  assert.equal(estado(M('pacha', 3, 'cumple', [{ monto: 500, cuenta: 'ps' }], 'despues')), 'despues')
})

test('pagos en partes completan el combo', () => {
  const m = M('lounge', 5, 'pm', [{ monto: 650, cuenta: 'ps' }, { monto: 650, cuenta: 'parthium' }])
  assert.equal(pagado(m), 1300)
  assert.equal(diferencia(m), 0)
  assert.equal(estado(m), 'pagada')
})

test('qué falta en una mesa', () => {
  assert.deepEqual(faltan(M('pacha', 2, null, [{ monto: 980 }], null, '')), ['combo', 'nombre'])
  assert.deepEqual(faltan(M('pacha', 2, 'cumple', [{ monto: 900 }])), ['¿paga después o comisión?'])
})

test('cuadre del contador: cuentas, por cobrar, comisión y 50% Pachamama', () => {
  const r = calcularMesas({
    'pacha-2': M('pacha', 2, 'cumple', [{ monto: 980, cuenta: 'ps' }]),
    'pacha-3': M('pacha', 3, 'pm', [{ monto: 1300, cuenta: 'ps' }]),
    'lounge-5': M('lounge', 5, 'pm', [{ monto: 1200, cuenta: 'parthium' }], 'comision'),
    'cholet-1': M('cholet', 1, 'cumple', [{ monto: 500, cuenta: 'mama' }], 'despues'),
    'cholet-2': M('cholet', 2, 'cumple', [{ monto: 880, cuenta: 'ps' }]),
    'vip-1': M('vip', 1, 'cumple', []),
  })
  assert.equal(r.cobrado, 4860)
  assert.deepEqual(r.porCuenta, { ps: 3160, parthium: 1200, mama: 500 })
  assert.equal(r.porArea.cholet, 1380)
  assert.equal(r.pachamama, 2500)
  assert.equal(r.mama, 1250)
  assert.equal(r.aMama, 650) // entró a Pacha Sunset → pasa a MAMA
  assert.equal(r.aSunset, 600) // entró a otra cuenta → vuelve a Pacha Sunset
  assert.equal(r.saldoSunset, 3160 - 650 + 600)
  assert.equal(r.porCobrar, 480)
  assert.equal(r.comision, 100)
  assert.equal(r.sinResolver, 1)
  assert.equal(r.ocupadas, 5)
})

test('lee lo guardado con el formato anterior', () => {
  const m = migrar({ mesas: [
    { area: 'pacha', numero: 2, monto: 500, cuenta: 'ps', combo: 'cumple', cliente: 'Ana' },
    { area: 'pacha', numero: 2, monto: 480, cuenta: 'parthium' },
    { area: 'cholet', numero: null, monto: 900 },
  ] })
  assert.deepEqual(Object.keys(m), ['pacha-2'])
  assert.equal(pagado(m['pacha-2']), 980)
})

test('formato simple de una fila: monto, cuenta, combo y titular', () => {
  const r = calcularMesas({
    'pacha-2': { area: 'pacha', numero: 2, monto: 980, cuenta: 'ps', combo: 'cumple', cliente: 'Ana' },
    'pacha-3': { area: 'pacha', numero: 3, monto: '1300', combo: 'pm', cliente: 'Luis' },
    'lounge-1': { area: 'lounge', numero: 1, monto: 700, cuenta: 'parthium', combo: 'jager', cliente: 'Rosa' },
    'vip-1': { area: 'vip', numero: 1, monto: '', combo: null, cliente: '' },
  })
  assert.equal(r.cobrado, 2980)
  assert.deepEqual(r.porCuenta, { ps: 2280, parthium: 700, mama: 0 })
  assert.equal(r.aMama, 650)
  assert.equal(r.ocupadas, 3)
})

test('combo según el monto', () => {
  assert.equal(comboPorMonto(980), 'cumple')
  assert.equal(comboPorMonto('1300'), 'pm')
  assert.equal(comboPorMonto(880), null)
})
