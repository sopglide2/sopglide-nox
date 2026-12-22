import { useCallback, useRef, useState } from 'react'

const Reconocedor = () =>
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

/**
 * Dictado con el reconocimiento de voz del navegador (Safari en iPad/iPhone y
 * Chrome lo traen gratis). Cada toque escucha una frase y la entrega a onTexto.
 */
export function useDictado(onTexto) {
  const [escuchando, setEscuchando] = useState(false)
  const [parcial, setParcial] = useState('')
  const [error, setError] = useState('')
  const rec = useRef(null)
  const ultimo = useRef('')
  const idioma = useRef('es-MX')
  const disponible = !!Reconocedor()

  const empezar = useCallback(() => {
    const R = Reconocedor()
    if (!R || rec.current) return
    const r = new R()
    r.lang = idioma.current
    r.interimResults = true
    r.continuous = false
    r.maxAlternatives = 1
    ultimo.current = ''
    r.onresult = (e) => {
      let t = ''
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript
      ultimo.current = t
      setParcial(t)
    }
    r.onerror = (e) => {
      if (e.error === 'language-not-supported' && idioma.current !== 'es-ES') idioma.current = 'es-ES'
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setError('Permite el micrófono o usa el del teclado')
      else if (e.error === 'no-speech') setError('No te escuché')
      else if (e.error !== 'aborted') setError('No pude escuchar, prueba otra vez')
    }
    r.onend = () => {
      rec.current = null
      setEscuchando(false)
      setParcial('')
      const t = ultimo.current.trim()
      if (t) onTexto(t)
    }
    setError('')
    try {
      r.start()
      rec.current = r
      setEscuchando(true)
    } catch {
      setError('No pude abrir el micrófono')
    }
  }, [onTexto])

  const parar = useCallback(() => rec.current?.stop(), [])

  return { disponible, escuchando, parcial, error, empezar, parar }
}
