import { test } from 'node:test'
import assert from 'node:assert/strict'
import { usosDesdeLineas, lineasDesdeTrozos } from '../src/lib/producto/leer.js'
import { buscar, clave } from '../src/lib/producto/catalogo.js'
import { calcularProducto, preciosDesdeFilas } from '../src/lib/producto/calculo.js'

// Precios inventados: los reales no van en el repositorio.
const P = { 'Coca-Cola 3L': 10, 'Sprite 3L': 10, 'Fernet Branca': 50, 'Ginger 1.5L': 5 }

test('lee líneas del PDF USO TOTAL', () => {
  const { fecha, usos } = usosDesdeLineas([
    'PACHA SUNSET Fecha: 18/12/2026', 'USO TOTAL', 'Producto Cantidad',
    'Fernet Branca 28', 'T olmeca chocolate 1', 'Havana Especial 700ml 39', 'Ginger 1.5L 110',
  ])
  assert.equal(fecha, '2026-12-18')
  assert.deepEqual(usos.map((u) => u.cantidad), [28, 1, 39, 110])
  assert.equal(usos[1].nombre, 'T olmeca chocolate')
})

test('arma líneas con trozos sueltos de la misma altura', () => {
  const t = (str, x, y) => ({ str, transform: [1, 0, 0, 1, x, y] })
  const lineas = lineasDesdeTrozos([t('28', 472, 649), t('Fernet Branca', 179, 649), t(' ', 268, 649), t('Producto', 191, 685)])
  assert.deepEqual(lineas, ['Producto', 'Fernet Branca 28'])
})

test('reconoce nombres del PDF y del Excel como el mismo producto', () => {
  assert.equal(buscar('Coca cola 3 litros').nombre, 'Coca-Cola 3L')
  assert.equal(buscar('COCA-COLA 3L').nombre, 'Coca-Cola 3L')
  assert.equal(buscar('Ginger 1.5 litros').nombre, 'Ginger 1.5L')
  assert.equal(buscar('Ron Havana Especial 1 L').nombre, 'havana especial 1L')
  assert.equal(buscar('Tequila dark chocolate').nombre, 'T olmeca chocolate')
  assert.equal(buscar('Gyn Amazonico ').nombre, 'Gyn Amazónico')
  assert.equal(buscar('Producto que no existe'), null)
  assert.equal(clave('Agua Tónica 900 ml'), 'aguatonica900ml')
})

test('mezcladores: siempre cantidad × precio (el Excel tenía 16 y 22 a mano)', () => {
  const r = calcularProducto([{ nombre: 'Coca cola 3 litros', cantidad: 15 }, { nombre: 'Sprite 3 litros', cantidad: 34 }], P)
  assert.deepEqual(r.filas.map((f) => f.subtotal), [150, 340])
  assert.equal(r.total, 490)
})

test('sin precio no se inventa: queda marcado y no suma', () => {
  const r = calcularProducto([{ nombre: 'Agua de 3l', cantidad: 2 }, { nombre: 'Fernet Branca', cantidad: 2 }], P)
  assert.deepEqual(r.faltanPrecio, ['Agua de 3l'])
  assert.equal(r.total, 100)
})

test('Camel no se cobra por unidad: va en Pago Camel', () => {
  const r = calcularProducto([{ nombre: 'Camel 2 click Grande', cantidad: 22 }, { nombre: 'Fernet Branca', cantidad: 1 }], P, [{ nombre: 'Pago Camel', monto: 997.05 }])
  assert.deepEqual(r.filas.map((f) => f.nombre), ['Fernet Branca'])
  assert.deepEqual(r.faltanPrecio, [])
  assert.equal(r.total, 1047.05)
})

test('extras (hielo, Camel) se suman aparte', () => {
  const r = calcularProducto([{ nombre: 'Fernet Branca', cantidad: 1 }], P, [{ nombre: 'Hielo', monto: 140 }, { nombre: 'Camel', monto: '997.05' }])
  assert.equal(r.sumaExtras, 1137.05)
  assert.equal(r.total, 1187.05)
})

test('precios desde la hoja Detalle producto del Excel', () => {
  const { precios, sinCatalogo } = preciosDesdeFilas([
    ['FERNET ', null, null], [2, 'Fernet Branca ', 82], [1, 'Coca cola 3 litros', 17.6], [6, 'PAGO HIELO', null], [9, 'Cosa rara', 5],
  ])
  assert.deepEqual(precios, { 'Fernet Branca': 82, 'Coca-Cola 3L': 17.6 })
  assert.deepEqual(sinCatalogo, ['Cosa rara'])
})
