// Nox dice la pregunta en voz alta (voz del propio iPad, gratis).
let voz = null
const elegirVoz = () => {
  const s = window.speechSynthesis
  const todas = s?.getVoices?.() ?? []
  voz = todas.find((v) => v.lang === 'es-MX') || todas.find((v) => v.lang?.startsWith('es')) || null
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  elegirVoz()
  window.speechSynthesis.addEventListener?.('voiceschanged', elegirVoz)
}

/** Dice el texto y llama alTerminar cuando acaba (o si el aparato no habla). */
export function hablar(texto, alTerminar) {
  const s = typeof window !== 'undefined' ? window.speechSynthesis : null
  let hecho = false
  const fin = () => { if (!hecho) { hecho = true; setTimeout(() => alTerminar?.(), 120) } }
  if (!s || typeof SpeechSynthesisUtterance === 'undefined') { fin(); return }
  s.cancel()
  const u = new SpeechSynthesisUtterance(texto)
  u.lang = voz?.lang || 'es-MX'
  if (voz) u.voice = voz
  u.rate = 1.05
  u.onend = fin
  u.onerror = fin
  // Por si el aparato no avisa que terminó
  setTimeout(fin, 900 + texto.length * 110)
  s.speak(u)
}

export const callar = () => window.speechSynthesis?.cancel()
