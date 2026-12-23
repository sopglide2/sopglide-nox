import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularResumen, filasMesas } from '../src/lib/resumen/calculo.js'
import { armarPdf, nombrePdf } from '../src/lib/resumen/pdf.js'

// Noche inventada (el repo es público: nada del Excel real).
const NOCHE = {
  caja: { enviado: true, montos: { efectivo: '1000', tarjeta: '500', qr: '2000', cover: '300', guardarropia: '100' } },
  mesas: {
    enviado: true,
    mesas: {
      'pacha-1': { area: 'pacha', numero: 1, cliente: 'Ana', combo: 'pm', pagos: [{ monto: 1300, cuenta: 'ps' }] },
      'lounge-2': { area: 'lounge', numero: 2, cliente: 'Beto', combo: 'pm', pagos: [{ monto: 1300, cuenta: 'mama' }] },
      'pacha-3': { area: 'pacha', numero: 3, cliente: 'Caro', combo: 'cumple', pagos: [{ monto: 880, cuenta: 'parthium' }], resto: 'comision' },
    },
  },
  pagos: { enviado: true, personal: [{ nombre: 'Uno', monto: '400' }, { nombre: '', monto: '' }], extras: [{ concepto: 'Taxi', monto: '50' }] },
  producto: { enviado: true, usos: [{ nombre: 'Fernet Branca', cantidad: 2 }], extras: [{ nombre: 'Pago hielo', monto: '100' }] },
  precios: { 'Fernet Branca': 80 },
}

test('resumen: ventas + mesas − egresos, y el 50% de MAMA aparte', () => {
  const r = calcularResumen(NOCHE)
  assert.equal(r.ventas, 3900)
  assert.equal(r.preventa, 3480)
  assert.equal(r.producto, 260) // 2 × 80 + hielo 100
  assert.equal(r.personal, 400)
  assert.equal(r.extras, 50)
  assert.equal(r.resultado, 3900 + 3480 - 260 - 400 - 50) // como el Excel
  assert.equal(r.mama, 1300) // la mitad de los dos Pachamama, sin importar la cuenta
  assert.equal(r.ganancia, r.resultado - 1300)
  assert.deepEqual(r.faltan, [])
})

test('resumen: la cascada termina en la ganancia', () => {
  const r = calcularResumen(NOCHE)
  const suma = r.cascada.reduce((s, p) => s + p.monto, 0)
  assert.equal(Math.round(suma * 100) / 100, r.ganancia)
})

test('resumen: noche vacía da cero y avisa qué falta', () => {
  const r = calcularResumen({})
  assert.equal(r.ganancia, 0)
  assert.deepEqual(r.faltan, ['ventas', 'mesas', 'personal', 'extras', 'producto'])
})

test('mesas del informe en orden de área y número, con la nota', () => {
  const f = filasMesas(NOCHE.mesas.mesas)
  assert.deepEqual(f.map((x) => `${x.area}-${x.numero}`), ['pacha-1', 'pacha-3', 'lounge-2'])
  assert.equal(f[1].nota, 'Comisión 100')
  assert.equal(f[2].cuenta, 'MAMA')
})

test('PDF: se arma con todas las partes', () => {
  const fecha = new Date(2026, 11, 12)
  const doc = armarPdf(fecha, calcularResumen(NOCHE))
  assert.ok(doc.getNumberOfPages() >= 1)
  assert.ok(doc.output('arraybuffer').byteLength > 2000)
  assert.equal(nombrePdf(fecha), 'Pacha 12 de diciembre 2026.pdf')
})

test('Pachamama: quién deposita la mitad a quién en cada cuenta', () => {
  const r = calcularResumen({
    mesas: {
      mesas: {
        'pacha-1': { area: 'pacha', numero: 1, combo: 'pm', pagos: [{ monto: 1300, cuenta: 'ps' }] },
        'pacha-2': { area: 'pacha', numero: 2, combo: 'pm', pagos: [{ monto: 1300, cuenta: 'mama' }] },
        'pacha-3': { area: 'pacha', numero: 3, combo: 'pm', pagos: [{ monto: 1200, cuenta: 'parthium' }] },
      },
    },
  })
  assert.deepEqual(r.detalle.mesas.envios.map((e) => `${e.de}>${e.a}:${e.monto}`), [
    'Pacha Sunset>MAMA:650', 'MAMA>Pacha Sunset:650', 'Parthium>MAMA:600', 'Parthium>Pacha Sunset:600',
  ])
  // La mitad es de MAMA sin importar la cuenta: la ganancia descuenta las tres.
  assert.equal(r.mama, 1900)
  assert.equal(r.ganancia, 3800 - 1900)
  // En Pacha Sunset queda: 1300 − 650 + 650 (de MAMA) + 600 (de Parthium).
  assert.equal(r.detalle.mesas.saldoSunset, 1900)
})
