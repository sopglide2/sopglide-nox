// Datos de ejemplo solo para ver el diseño. Los reales vendrán de Supabase.
// Montos del sábado 12/09 (Excel de la admin) repartidos en diciembre.
export const NOCHES_EJEMPLO = {
  '2026-12-05': {
    resultado: 17940, mama: 2850,
    partes: { mesas: 'Jeri', ventas: 'Caja', personal: 'Angie', extras: 'Angie', producto: 'Yessi' },
    enviadas: ['mesas', 'ventas', 'personal', 'extras', 'producto'],
    cerrada: true,
  },
  '2026-12-12': {
    resultado: 18524.52, mama: 3250,
    partes: { mesas: 'Jeri', ventas: 'Caja', personal: 'Angie', extras: 'Angie', producto: 'Yessi' },
    enviadas: ['mesas', 'ventas', 'personal', 'extras', 'producto'],
    cerrada: true,
  },
  '2026-12-19': {
    entro: 82904,
    partes: { mesas: 'Jeri', ventas: 'Caja', personal: 'Angie', extras: 'Angie', producto: 'Yessi' },
    enviadas: ['mesas', 'ventas', 'personal', 'extras'],
    cerrada: false,
  },
}
