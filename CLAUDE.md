# Nox — guía del proyecto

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
- Publicación (la app se llama solo "Nox"; la dirección sigue con `sopglide-nox`): al unir a `main`, `.github/workflows/publicar.yml` prueba,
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
- Hecho: Mesas (sábado → Mesas) = "libro con ticket" (el dueño lo eligió entre 3
  ideas; rechazó voz, modales y el plano oscuro). Sin ventanas: todas las áreas y
  mesas en una lista (`FilaMesa.jsx`); en la fila se escribe monto, se elige combo
  (se deduce del monto si no se eligió) y titular; cuenta Sunset por defecto con
  botón ⇄. Sin comisiones. Al lado (iPad) o abajo (celular, botón TICKET) un ticket
  (`Ticket.jsx`) que suma solo: cada cuenta, total, Pachamama separada por cuenta (en
  Pacha → "Depositar a MAMA"; en MAMA/Parthium → "Depositar a Pacha"), borde de abajo cortado, y saldo final de Pacha Sunset (centrado). Sin lista de mesas en el ticket.
  Combo y cuenta: mismo tamaño y un solo color (pedido del dueño).
  Animaciones: usar `gsap.fromTo`/`gsap.set` (con `from` las entradas quedaban a medias).
- Hecho: Caja de la noche (sábado → Ventas, `Caja.jsx`, `lib/caja/calculo.js`) =
  "visor en bento grid" (el dueño lo eligió entre 3 ideas; rechazó copiar el estilo de
  Mesas). 6 tarjetas: visor oscuro con total de ventas y destinos (efectivo a entregar
  = efectivo + cover + guardarropía; tarjetas al banco; QR a la cuenta) + 5 tarjetas de
  vidrio con montos grandes que se escriben ahí; la activa se hunde (neumorphism);
  Enviar con relieve. Igual que las hojas "Ingresos x venta"/"Mov efectivo" del Excel.
- Hecho: guardado en línea en el proyecto Supabase **jarvis-mesas** (tablas `nox_` y esquema
  `nox_priv`, aparte de Jarvis: una cuenta de Jarvis no da acceso a Nox), migración en
  `supabase/migrations/` (las dos primeras fueron para SopScan, antes de mudarse). Entrar o crear cuenta (`screens/Acceso.jsx`, tarjeta neumorphism;
  una cuenta nueva no ve nada hasta estar en `nox_miembros`;
  `providers/AuthProvider.jsx`); solo entran las cuentas de `nox_miembros` (hoy el dueño y la administradora; el personal anota en el iPad del dueño),
  rol admin o "parte" con sus partes (mesas, caja, pagos, producto, precios).
  Todo dato se guarda con `guardar()`/`leer()` de `src/lib/nube.js` (equipo + tabla
  `nox_datos`, una fila por llave `nox-<parte>-<fecha>`). Caja de la noche se llena sola
  con los cierres de PayPos: Edge Function `nox-cierres` en el Supabase de PayPos (SopScan,
  código en `supabase/functions/`), que recibe la sesión de Nox y pregunta a jarvis-mesas
  (`nox_mi_acceso`) si tiene permiso de caja; sábado 12:00 → domingo 14:00 Bolivia;
  suma en `lib/caja/paypos.js`; si se corrige a mano, queda lo manual.
- Hecho: pantalla del sábado = "atardecer" (el dueño lo eligió entre 5 ideas; las tarjetas
  blancas le parecían comunes). `components/noche/Atardecer.jsx`: las 5 partes en un arco
  (en celular baja por la izquierda) con su monto; el sol avanza según cuántas partes se
  mandaron y se refleja en el mar de abajo (total "Entró" y botón Resumen). Tocar una parte
  lleva el sol hasta ella y la abre. Montos con `calcularResumen`.
- Hecho: Resumen (sábado → Resumen, solo admin; `screens/Resumen.jsx`, `lib/resumen/`) =
  "cascada": ganancia grande y barras que bajan de Ventas + Mesas − Producto − Personal −
  Extras = Resultado (lo mismo que el Excel) − 50% MAMA (mitad de todo Pachamama, sin
  importar la cuenta) = Ganancia de Pacha. "Descargar PDF" (jsPDF, se arma en el equipo):
  resumen, ventas, cada mesa, por área y por cuenta, personal y extras con su firma,
  producto. En iPad abre Compartir (Guardar en Archivos, WhatsApp).
