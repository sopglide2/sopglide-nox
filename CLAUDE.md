# Sopglide Nox — guía del proyecto

Cierre de cada sábado de Pacha Sunset. Cada persona entra con su usuario y
manda su parte (Mesas, Ventas, Personal, Extras, Producto). La admin ve en el
calendario qué sábados están completos (✓) y cuáles esperan algo, abre la
noche y descarga el informe (como el Excel "PACHA 12 DE SEPTIEMBRE", ya
corregido: mezcladores bien calculados y 50% de Pachamama a MAMA).

## Reglas en cada cambio

1. **Animaciones: siempre GSAP**, importado solo desde `@/lib/gsap`. En
   componentes usa `useGSAP` con `scope`, nunca `useEffect` para animar.
2. **Scroll: Lenis**, montado una vez en `src/providers/SmoothScroll.jsx`.
   Capas con scroll propio llevan `data-lenis-prevent`.
3. **Estilo**: claro, degradados celestes con toques de noche (`bg-abyss`).
   Nada de violeta ni morado. Tokens en `src/index.css`; clases con `cn()`.
   Componentes en `src/components/ui/` con pocas piezas y un solo movimiento.
4. **`prefers-reduced-motion`**: toda animación revisa `prefersReducedMotion()`.
5. **Celular primero**: botones de 44px mínimo, nada que ensanche 360px,
   números con `tabular`.
6. **Textos en español (Bolivia)**, cortos. Montos `Bs. 1.300` (`bs()` de `@/lib/formato`).

## Seguridad (repositorio público)

Nunca subas claves, números de cuenta ni datos de clientes. Solo la clave
pública de Supabase va en la página; lo demás en secretos de Supabase.

## Comandos

- `npm install`, `npm run dev`, `npm run build`, `npm test` (`tests/`).
- Publicación: al unir a `main`, `.github/workflows/publicar.yml` prueba,
  compila y publica en https://sopglide2.github.io/sopglide-nox/
  (`base: '/sopglide-nox/'`).

## Estado

- Hecho: inicio en una sola pantalla sin scroll: logo Pacha, carrusel de sábados
  (2 meses atrás y 2 adelante, centrado en el que falta cerrar) y resumen abajo.
  Tocar un sábado abre la noche con animación.
  Fondo "noche" (azul degradado) por defecto; también "cielo" y "hielo" (`?fondo=`).
  Usa datos de ejemplo (`src/data/ejemplo.js`).
- Hecho: Producto (sábado → Producto): se sube el PDF "USO TOTAL" del PayPos,
  se lee con pdf.js (`src/lib/producto/leer.js`), cada nombre se junta con el
  catálogo (`catalogo.js`, nombres del PayPos y del Excel) y se multiplica por
  su precio (`calculo.js`). Lista de 4 columnas: producto, usado, precio, costo.
  Los precios ya vienen en Nox (`src/data/precios.js`, del Excel del 12/09): el
  dueño pidió que solo se suba el PDF. Quedan visibles en el repo y la página
  (el dueño lo sabe). "Editar precios" guarda cambios en el equipo. Los Camel van juntos en "Pago Camel". En las partes no van nombres
  de personas, solo el nombre de la parte. Sin almacén/stock (el dueño no lo necesita).
  Datos de cada noche guardados en el equipo (localStorage) hasta tener Supabase.
- Hecho: Mesas (sábado → Mesas): se dicta cada mesa con el micrófono (reconocimiento
  de voz del navegador, gratis; `src/lib/mesas/useDictado.js`) o se escribe:
  "Pacha 2, 980, Pacha Sunset, José Benito". `src/lib/mesas/voz.js` saca área,
  número, monto (también en palabras), cuenta, cliente y Pachamama (1300 o dicho).
  Si falta algo se abre la hoja para corregir. `calculo.js` suma por área y cuenta y
  el 50% de Pachamama (en Sunset pasa a MAMA; en otra cuenta vuelve a Sunset).
  Paso a paso (lo pidió el dueño): al tocar el micrófono Nox pregunta en voz alta y en
  pantalla mesa → monto → cuenta → combo → nombre (`PASOS`/`responderPaso` en voz.js,
  `hablar.js`), escucha cada respuesta y sigue con la próxima mesa hasta "Terminar".
  Combos = los de Jarvis (`COMBOS` en catalogo.js).
- Falta: usuarios y roles, Supabase, Ventas, Personal, Extras, informe.
