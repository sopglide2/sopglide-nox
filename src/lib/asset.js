/** Ruta a un archivo de public/ respetando la base de GitHub Pages. */
export const asset = (ruta) => import.meta.env.BASE_URL + ruta.replace(/^\//, '')
