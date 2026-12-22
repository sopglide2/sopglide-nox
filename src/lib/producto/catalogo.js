// Catálogo de productos de Pacha: nombre como sale del PayPos, categoría
// (como en la hoja "Detalle producto") y otros nombres con que aparece
// en el Excel de la admin. Solo nombres: los precios NO van en el código.

export const CATEGORIAS = ['Fernet', 'Ron', 'Gyn', 'Tequila', 'Vodka', 'Jager', 'Singani', 'Whisky y espumante',
  'Cervezas', 'Aguas', 'Mambo', 'Mezcladores', 'Camel', 'Otros']

const C = (categoria, nombre, ...otros) => ({ categoria, nombre, otros })
// Los Camel no se cobran por unidad: van todos juntos en "Pago Camel" (como en el Excel).
const aparte = (p) => ({ ...p, aparte: true })

export const CATALOGO = [
  C('Fernet', 'Fernet Branca'), C('Fernet', 'Fernet Buhero'),
  C('Ron', 'Havana Especial 700ml', 'Ron Havana Especial'), C('Ron', 'havana especial 1L', 'Ron Havana Especial 1 L'),
  C('Ron', 'havana 7 años', 'Ron Havana 7 años'), C('Ron', 'Havana Reserva', 'Ron Havana Reserva'),
  C('Ron', 'Flor de caña 7 años'), C('Ron', 'Flor de caña 5 años'),
  C('Gyn', 'Gyn Andina'), C('Gyn', 'Gyn Manzana'), C('Gyn', 'Gyn Frutilla'), C('Gyn', 'Gyn Amazónico'),
  C('Gyn', 'Gyn Frutos del Bosque'), C('Gyn', 'Beefeater pink'),
  C('Tequila', 'T olmeca chocolate', 'Tequila dark chocolate', 'Tolmeca chocolate'),
  C('Tequila', 'T olmeca reposado', 'Tequila Reposado', 'Tolmeca reposado'), C('Tequila', 'Tequila Rose'),
  C('Tequila', 'Tequila Jose Cuervo'),
  C('Vodka', 'Vodka 1825'), C('Jager', 'Jager'),
  C('Singani', 'Casa Real'), C('Singani', 'don lucho'), C('Singani', 'Singani cristalino'), C('Singani', 'Viuda'), C('Singani', 'Parrales'),
  C('Whisky y espumante', 'Black Label 750 ml', 'Black lebel 750 ml'), C('Whisky y espumante', 'Red Label', 'Red Lebel'),
  C('Whisky y espumante', 'Black Label 1L', 'Black lebel 1 litro'), C('Whisky y espumante', 'Chivas'),
  C('Whisky y espumante', 'Altosama'), C('Whisky y espumante', 'Tres plumas chocolate blanco'),
  C('Cervezas', 'Cerveza Huari'), C('Cervezas', 'Cerveza Corona'), C('Cervezas', 'Corona Cero', 'Cerveza Corona Cero'),
  C('Cervezas', 'Golden', 'Cerveza en lata Golden'), C('Cervezas', 'Paceña Lata'), C('Cervezas', 'Cerveza Budweiser'),
  C('Aguas', 'Agua Pacha'), C('Aguas', 'Agua Vital Normal'), C('Aguas', 'Agua Vital con Gas'), C('Aguas', 'Agua de 3l'),
  C('Aguas', 'BOTELLON DE GAS'),
  C('Mambo', 'MAMBO Maracuyá', 'Mambo Maracuya'), C('Mambo', 'MAMBO Uva'), C('Mambo', 'MAMBO Manzana'),
  C('Mambo', 'MAMBO LIMON'), C('Mambo', 'MAMBO BOTANICO'),
  C('Mezcladores', 'Coca-Cola 3L', 'Coca cola 3 litros'), C('Mezcladores', 'Sprite 3L', 'Sprite 3 litros'),
  C('Mezcladores', 'Coca-Cola 2L', 'Coca Cola 2 litros'), C('Mezcladores', 'Sprite 2L', 'Sprite 2 litros'),
  C('Mezcladores', 'Sprite 1L', 'Sprite 1 L.'), C('Mezcladores', 'Simba Pomelo'), C('Mezcladores', 'Monster'),
  C('Mezcladores', 'Red Bull'), C('Mezcladores', 'Agua Tónica 900 ml', 'Agua Tonica'),
  C('Mezcladores', 'Ginger 900 ml', 'Ginger 990 ml'), C('Mezcladores', 'Ginger 1.5L', 'Ginger 1.5 litros'),
  C('Mezcladores', 'COCACOLA 300ML', 'Coca Cola 300 ml'), C('Mezcladores', 'FANTA 300ML', 'Fanta 300 ml'),
  C('Mezcladores', 'FANTA MORADA'), C('Mezcladores', 'Sprite 300 ml'), C('Mezcladores', 'Sante'), C('Mezcladores', 'Pura Vida'),
  aparte(C('Camel', 'Camel 2 click Grande')), aparte(C('Camel', 'Camel 1 click Grande')), aparte(C('Camel', 'Camel 2 click Pequeño')),
  aparte(C('Camel', 'Camel 1 click Pequeño')),
  C('Otros', '37 lenguas'), C('Otros', 'APEROL SPRITZ'), C('Otros', 'Flamboyant'), C('Otros', 'Blue Curacao'),
  C('Otros', 'Granadina'), C('Otros', 'Cocalero'), C('Otros', 'Limoncello'), C('Otros', 'Arancello'), C('Otros', 'Tundiqui'),
]

/** Clave para comparar nombres: sin tildes, mayúsculas, guiones ni espacios; "litro(s)" → "l". */
export function clave(nombre) {
  return nombre
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/(\d)\s*litros?\b/g, '$1l')
    .replace(/(\d)\s*l\.?\b/g, '$1l')
    .replace(/[^a-z0-9.]/g, '')
    .replace(/\.$/, '')
}

const INDICE = new Map()
for (const p of CATALOGO) for (const n of [p.nombre, ...p.otros]) INDICE.set(clave(n), p)

/** Producto del catálogo para un nombre (del PDF o del Excel), o null. */
export const buscar = (nombre) => INDICE.get(clave(nombre)) ?? null
