import { Link } from 'react-router-dom'
import { Heart, MapPin, Loader2 } from 'lucide-react'
import { urlFoto } from '../api'
import Estrellas from '../ui/Estrellas'
import { useWeb } from './WebContext'

// Grilla tipo mosaico (columnas de distinta altura)
export default function Mosaico({ items, cargando, vacio, mostrarLocal = true }) {
  if (!cargando && !items.length) return <div className="py-20 text-center text-gray-400">{vacio}</div>
  return (
    <>
      <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5 2xl:columns-6">
        {items.map((t) => <TarjetaEstilo key={t.id_trabajo} trabajo={t} mostrarLocal={mostrarLocal} />)}
      </div>
      {cargando && <div className="flex justify-center py-10"><Loader2 className="animate-spin text-gray-400" size={32} /></div>}
    </>
  )
}

export function TarjetaEstilo({ trabajo: t, mostrarLocal }) {
  const { favoritos, alternarFavorito } = useWeb()
  const guardado = favoritos.has(t.id_trabajo)
  return (
    <div className="mb-4 break-inside-avoid">
      <div className="group relative overflow-hidden rounded-2xl bg-gray-100">
        <Link to={`/estilo/${t.id_trabajo}`} className="block cursor-zoom-in">
          {t.portada
            ? <img src={urlFoto(t.portada)} alt={t.nombre} loading="lazy" className="w-full object-cover" />
            : <div className="aspect-[3/4]" />}
          <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/40" />
          <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium opacity-0 transition group-hover:opacity-100">
            {t.nombre}
          </span>
        </Link>
        <button
          onClick={() => alternarFavorito(t.id_trabajo)}
          className={`absolute right-3 top-3 flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold transition ${guardado ? 'bg-gray-900 text-white' : 'bg-rose-600 text-white lg:opacity-0 lg:group-hover:opacity-100'}`}
        >
          <Heart size={14} className={guardado ? 'fill-white' : ''} /> {guardado ? 'Guardado' : 'Guardar'}
        </button>
      </div>
      {mostrarLocal && t.local_nombre && (
        <Link to={`/local/${t.local_slug}`} className="mt-2 block px-1">
          <p className="truncate text-sm font-semibold hover:underline">{t.local_nombre}</p>
          <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
            <span className="flex min-w-0 items-center gap-1 truncate">
              <MapPin size={12} className="shrink-0" />
              {t.distancia_km != null ? `a ${t.distancia_km < 1 ? `${Math.round(t.distancia_km * 1000)} m` : `${t.distancia_km.toFixed(1)} km`}` : (t.zona || 'Sin zona')}
            </span>
            <Estrellas valor={t.puntaje_local} tamano={11} />
          </div>
        </Link>
      )}
    </div>
  )
}
