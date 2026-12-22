import { test } from 'node:test'
import assert from 'node:assert/strict'
import { leerDictado, numerosEnPalabras, faltan, responderPaso, siguientePaso } from '../src/lib/mesas/voz.js'
import { calcularMesas, ordenar } from '../src/lib/mesas/calculo.js'

// Nombres inventados: los clientes reales no van en el repositorio.
test('lee el dictado del ejemplo', () => {
  const [m] = leerDictado('Pacha 2 980. Cuenta de Pacha Sunset nombre de José Benito')
  assert.deepEqual(m, { area: 'pacha', numero: 2, monto: 980, cuenta: 'ps', combo: 'cumple', cliente: 'José Benito', pm: false })
})

test('números dichos con palabras', () => {
  assert.equal(numerosEnPalabras('pacha dos novecientos ochenta'), 'pacha 2 980')
  assert.equal(numerosEnPalabras('mil trescientos'), '1300')
  assert.equal(numerosEnPalabras('ochocientos ochenta'), '880')
  assert.equal(numerosEnPalabras('setecientos cincuenta y cinco'), '755')
  const [m] = leerDictado('lounge cinco mil trescientos parthium ana luz')
  assert.equal(m.numero, 5); assert.equal(m.monto, 1300); assert.equal(m.cuenta, 'parthium')
})

test('Pachamama: por nombre o por 1300; "pacha mama" no es el área Pacha', () => {
  const [a] = leerDictado('pacha 3 pacha mama 1200 cuenta mamá Rosa')
  assert.equal(a.area, 'pacha'); assert.equal(a.pm, true); assert.equal(a.cuenta, 'mama'); assert.equal(a.monto, 1200)
  const [b] = leerDictado('Lounge 5, 1.300, Parthium, Luis')
  assert.equal(b.pm, true); assert.equal(b.monto, 1300)
})

test('Cholet sin número y varias mesas en un solo dictado', () => {
  const [c] = leerDictado('Cholet 900 cuenta mama a nombre de Ana Pérez')
  assert.equal(c.area, 'cholet'); assert.equal(c.numero, null); assert.equal(c.monto, 900); assert.equal(c.cliente, 'Ana Pérez')
  const dos = leerDictado('Parrales 11 980 partium Juan lounge 3 980 Rosa')
  assert.deepEqual(dos.map((m) => [m.area, m.numero, m.cliente]), [['parrales', 11, 'Juan'], ['lounge', 3, 'Rosa']])
})

test('avisa qué falta', () => {
  const [m] = leerDictado('pacha 4')
  assert.deepEqual(faltan(m), ['monto', 'nombre'])
})

test('cuadre: por cuenta y 50% de Pachamama', () => {
  const r = calcularMesas([
    { area: 'pacha', numero: 2, monto: 980, cuenta: 'ps', pm: false },
    { area: 'pacha', numero: 3, monto: 1300, cuenta: 'ps', pm: true },
    { area: 'lounge', numero: 5, monto: 1200, cuenta: 'parthium', pm: true },
    { area: 'cholet', numero: null, monto: 900, cuenta: null, pm: false },
  ])
  assert.equal(r.total, 4380)
  assert.deepEqual(r.porCuenta, { ps: 3180, parthium: 1200, mama: 0 })
  assert.equal(r.pachamama, 2500)
  assert.equal(r.mama, 1250)
  assert.equal(r.aMama, 650) // entró a Pacha Sunset → pasa a MAMA
  assert.equal(r.aSunset, 600) // entró a otra cuenta → vuelve a Pacha Sunset
  assert.equal(r.porArea.pacha, 2280)
})

test('ordena como el Excel', () => {
  const o = ordenar([{ area: 'lounge', numero: 1 }, { area: 'pacha', numero: 9 }, { area: 'pacha', numero: 2 }])
  assert.deepEqual(o.map((m) => m.area + m.numero), ['pacha2', 'pacha9', 'lounge1'])
})

test('paso a paso: mesa, monto, cuenta, combo y nombre', () => {
  let m = { area: null, numero: null, monto: null, cuenta: null, combo: null, cliente: '', pm: false }
  const orden = []
  for (const [paso, dicho] of [['mesa', 'Pacha dos'], ['monto', 'mil doscientos'], ['cuenta', 'pacha'], ['combo', 'pacha mama'], ['cliente', 'a nombre de José Benito']]) {
    const r = responderPaso(paso, dicho, m)
    assert.equal(r.entendido, true, paso)
    m = r.mesa
    orden.push(siguientePaso(m))
  }
  assert.deepEqual(orden, ['monto', 'cuenta', 'combo', 'cliente', null])
  assert.deepEqual(m, { area: 'pacha', numero: 2, monto: 1200, cuenta: 'ps', combo: 'pm', cliente: 'José Benito', pm: true })
})

test('paso a paso: si no entiende lo dice, y aprovecha lo dicho de más', () => {
  const vacia = { area: null, numero: null, monto: null, cuenta: null, combo: null, cliente: '', pm: false }
  assert.equal(responderPaso('mesa', 'hola', vacia).entendido, false)
  assert.equal(responderPaso('combo', 'no sé', vacia).entendido, false)
  const r = responderPaso('mesa', 'lounge 5 980 parthium', vacia)
  assert.equal(siguientePaso(r.mesa), 'combo')
})
