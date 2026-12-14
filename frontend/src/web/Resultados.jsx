import { useSearchParams } from 'react-router-dom'
import Mosaico from './Mosaico'
import useBusqueda from './useBusqueda'

export default function Resultados() {
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  const modo = params.get('modo') === 'zona' ? 'zona' : 'general'
  const filtros = { q, modo }
  if (modo === 'zona') Object.assign(filtros, { lat: params.get('lat'), lng: params.get('lng'), radio_km: 50 })
  const { items, cargando, hayMas, cargarMas } = useBusqueda(filtros)

  return (
    <>
      <div className="py-6">
        <h1 className="text-2xl font-bold">{q ? <>Estilos de <span className="capitalize">“{q}”</span></> : 'Todos los estilos'}</h1>
        <p className="text-sm text-gray-500">
          {modo === 'zona' ? 'Ordenados por cercanía: los locales más cercanos primero (hasta 50 km)' : 'Ordenados por los locales mejor valorados'}
        </p>
      </div>
      <Mosaico items={items} cargando={cargando}
        vacio={modo === 'zona' ? 'No encontramos ese estilo cerca tuyo. Probá con búsqueda general.' : 'No encontramos ese estilo. Probá con otra palabra.'} />
      {hayMas && !cargando && <div className="text-center"><button onClick={cargarMas} className="rounded-full bg-gray-100 px-6 py-3 font-semibold hover:bg-gray-200">Ver más</button></div>}
    </>
  )
}
