import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, MapPin, Globe } from 'lucide-react'
import { toast } from 'sonner'
import api from '../api'

// Buscador con la lupa: nombre genérico + tipo de búsqueda (general o por zona)
export default function BarraBusqueda() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [modo, setModo] = useState(params.get('modo') || 'general')
  const [sugerencias, setSugerencias] = useState([])
  const [abierto, setAbierto] = useState(false)

  useEffect(() => { setQ(params.get('q') || ''); setModo(params.get('modo') || 'general') }, [params])

  useEffect(() => {
    const t = setTimeout(() => api.get('/estilos', { params: { q } }).then((r) => setSugerencias(r.data)).catch(() => {}), 200)
    return () => clearTimeout(t)
  }, [q])

  function buscar(texto = q, m = modo) {
    setAbierto(false)
    const ir = (extra = '') => navigate(`/buscar?q=${encodeURIComponent(texto.trim())}&modo=${m}${extra}`)
    if (m !== 'zona') return ir()
    if (!navigator.geolocation) return toast.error('Tu navegador no permite usar tu ubicación')
    toast.loading('Buscando tu ubicación...', { id: 'geo' })
    navigator.geolocation.getCurrentPosition(
      (p) => { toast.dismiss('geo'); ir(`&lat=${p.coords.latitude.toFixed(4)}&lng=${p.coords.longitude.toFixed(4)}`) },
      () => { toast.error('No pudimos obtener tu ubicación. Probá con búsqueda general.', { id: 'geo' }) },
      { timeout: 10000 },
    )
  }

  return (
    <form className="relative flex w-full items-center rounded-full bg-gray-100 focus-within:ring-2 focus-within:ring-rose-200"
      onSubmit={(e) => { e.preventDefault(); buscar() }}>
      <Search size={18} className="ml-4 shrink-0 text-gray-500" />
      <input
        className="w-full bg-transparent px-3 py-2.5 text-sm outline-none" placeholder="Buscá un estilo: fade, mullet, rulos..."
        value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setAbierto(true)} onBlur={() => setTimeout(() => setAbierto(false), 150)}
      />
      <div className="mr-1 flex shrink-0 rounded-full bg-white p-0.5 text-xs shadow-sm">
        {[['general', Globe, 'General'], ['zona', MapPin, 'Por zona']].map(([v, Icono, t]) => (
          <button key={v} type="button" onClick={() => { setModo(v); if (q || v === 'zona') buscar(q, v) }}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 ${modo === v ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
            <Icono size={13} /> <span className="hidden sm:inline">{t}</span>
          </button>
        ))}
      </div>
      {abierto && sugerencias.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-2xl bg-white p-2 shadow-xl">
          <p className="px-3 py-1 text-xs font-semibold text-gray-400">Estilos</p>
          {sugerencias.map((s) => (
            <button key={s.estilo} type="button" onMouseDown={() => { setQ(s.estilo); buscar(s.estilo) }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-gray-100">
              <span className="flex items-center gap-2"><Search size={14} className="text-gray-400" /> {s.estilo}</span>
              <span className="text-xs text-gray-400">{s.trabajos}</span>
            </button>
          ))}
        </div>
      )}
    </form>
  )
}
