import { useCallback, useEffect, useRef, useState } from 'react'

const Reconocedor = () =>
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

const IDIOMAS = ['es-MX', 'es-ES', '']
const SILENCIO = 1600 // ms sin palabras nuevas → se da por terminada la frase
const MAXIMO = 20000

/**
 * Dictado con el reconocimiento de voz del navegador (Safari en iPad/iPhone y
 * Chrome lo traen gratis). Cada toque escucha una frase y la entrega a onTexto.
 * En iPad la escucha a veces no termina sola: se corta tras un silencio.
 */
export function useDictado(onTexto, onNada) {
  const [escuchando, setEscuchando] = useState(false)
  const [parcial, setParcial] = useState('')
  const [error, setError] = useState('')
  const rec = useRef(null)
  const ultimo = useRef('')
  const fallo = useRef('')
  const idioma = useRef(0)
  const silencio = useRef(null)
  const tope = useRef(null)
  const alTexto = useRef(onTexto)
  alTexto.current = onTexto
  const alNada = useRef(onNada)
  alNada.current = onNada
  const disponible = !!Reconocedor()

  const limpiarTiempos = () => { clearTimeout(silencio.current); clearTimeout(tope.current) }
  useEffect(() => () => { limpiarTiempos(); rec.current?.abort() }, [])

  const empezar = useCallback(() => {
    const R = Reconocedor()
    if (!R) {
      setError(window.navigator.standalone
        ? 'Ábrelo en Safari para usar la voz, o usa el micrófono del teclado'
        : 'Este navegador no trae voz. Usa Safari o el micrófono del teclado')
      return
    }
    if (rec.current) return
    const r = new R()
    if (IDIOMAS[idioma.current]) r.lang = IDIOMAS[idioma.current]
    r.interimResults = true
    r.continuous = true
    r.maxAlternatives = 1
    ultimo.current = ''
    fallo.current = ''
    r.onresult = (e) => {
      let t = ''
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript
      ultimo.current = t
      setParcial(t)
      clearTimeout(silencio.current)
      silencio.current = setTimeout(() => r.stop(), SILENCIO)
    }
    r.onerror = (e) => { fallo.current = e.error }
    r.onend = () => {
      limpiarTiempos()
      rec.current = null
      setEscuchando(false)
      setParcial('')
      const t = ultimo.current.trim()
      if (t) { setError(''); alTexto.current(t); return }
      const f = fallo.current
      if (f === 'language-not-supported' && idioma.current < IDIOMAS.length - 1) {
        idioma.current += 1
        setError('Toca otra vez el micrófono')
      } else if (f === 'not-allowed') setError('Sin permiso del micrófono: Ajustes › Safari › Micrófono › Permitir')
      else if (f === 'service-not-allowed') setError('Activa Siri y Dictado en Ajustes del iPad, o usa el micrófono del teclado')
      else if (f === 'audio-capture') setError('No encuentro el micrófono')
      else if (f === 'network') setError('Sin internet: la voz necesita conexión')
      else if (f === 'aborted') setError('')
      else if (alNada.current?.()) setError('')
      else {
        // Sin texto ni error: en iPad pasa si el idioma no está; se prueba el siguiente
        idioma.current = (idioma.current + 1) % IDIOMAS.length
        setError('No me llegó nada. Prueba otra vez o usa el micrófono del teclado')
      }
    }
    setError('')
    try {
      r.start()
      rec.current = r
      setEscuchando(true)
      tope.current = setTimeout(() => r.stop(), MAXIMO)
    } catch {
      setError('No pude abrir el micrófono')
    }
  }, [])

  const parar = useCallback(() => rec.current?.stop(), [])

  return { disponible, escuchando, parcial, error, empezar, parar }
}
