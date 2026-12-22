import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'lenis/dist/lenis.css'
import './index.css'
import App from './App.jsx'
import SmoothScroll from '@/providers/SmoothScroll.jsx'

// Fondo de la página: ?fondo=cielo | noche | hielo (se recuerda en este equipo).
const FONDOS = ['cielo', 'noche', 'hielo']
const pedido = new URLSearchParams(location.search).get('fondo')
if (FONDOS.includes(pedido)) localStorage.setItem('nox-fondo', pedido)
const fondo = localStorage.getItem('nox-fondo')
document.documentElement.dataset.fondo = FONDOS.includes(fondo) ? fondo : 'noche'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SmoothScroll>
      <App />
    </SmoothScroll>
  </StrictMode>,
)
