import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import Mosaico from './Mosaico'
import useBusqueda from './useBusqueda'

export default function Inicio() {
  const [estilos, setEstilos] = useState([])
  const { items, cargando, hayMas, cargarMas } = useBusqueda({ modo: 'general' })

  useEffect(() => { api.get('/estilos').then((r) => setEstilos(r.data)).catch(() => {}) }, [])

  return (
    <>
      <section className="py-8 text-center sm:py-12">
        <h1 className="text-3xl font-bold sm:text-5xl">Encontrá tu próximo corte</h1>
        <p className="mx-auto mt-3 max-w-xl text-gray-600">Mirá trabajos reales de peluquerías, elegí el estilo que te gusta y descubrí quién lo hace mejor cerca tuyo.</p>
        {estilos.length > 0 && (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {estilos.map((e) => (
              <Link key={e.estilo} to={`/buscar?q=${encodeURIComponent(e.estilo)}&modo=general`}
                className="rounded-full bg-gray-100 px-4 py-2 text-sm font-medium capitalize hover:bg-gray-200">{e.estilo}</Link>
            ))}
          </div>
        )}
      </section>
      <Mosaico items={items} cargando={cargando} vacio="Todavía no hay estilos publicados" />
      {hayMas && !cargando && <div className="text-center"><button onClick={cargarMas} className="rounded-full bg-gray-100 px-6 py-3 font-semibold hover:bg-gray-200">Ver más</button></div>}
    </>
  )
}
