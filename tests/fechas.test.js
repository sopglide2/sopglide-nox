import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sabadosDelMes, clave, diasHasta, moverMes } from '../src/lib/fechas.js'

test('sábados de diciembre 2026', () => {
  assert.deepEqual(sabadosDelMes(2026, 11).map(clave), ['2026-12-05', '2026-12-12', '2026-12-19', '2026-12-26'])
})

test('mes con cinco sábados (enero 2027)', () => {
  assert.equal(sabadosDelMes(2027, 0).length, 5)
  assert.equal(clave(sabadosDelMes(2027, 0)[0]), '2027-01-02')
})

test('mes que empieza en sábado (agosto 2026)', () => {
  assert.equal(clave(sabadosDelMes(2026, 7)[0]), '2026-08-01')
})

test('días hasta el sábado', () => {
  assert.equal(diasHasta(new Date(2026, 11, 26), new Date(2026, 11, 21, 23, 0)), 5)
  assert.equal(diasHasta(new Date(2026, 11, 19), new Date(2026, 11, 21)), -2)
})

test('mover mes cruza el año', () => {
  assert.deepEqual(moverMes({ anio: 2026, mes: 11 }, 1), { anio: 2027, mes: 0 })
  assert.deepEqual(moverMes({ anio: 2027, mes: 0 }, -1), { anio: 2026, mes: 11 })
})

import { sabadosAlrededor } from '../src/lib/fechas.js'

test('sábados alrededor de hoy, en orden y sin repetir', () => {
  const lista = sabadosAlrededor(new Date(2026, 11, 22), 1, 1).map(clave)
  assert.equal(lista[0], '2026-11-07')
  assert.equal(lista.at(-1), '2027-01-30')
  assert.equal(lista.length, 4 + 4 + 5)
  assert.deepEqual([...lista].sort(), lista)
})
