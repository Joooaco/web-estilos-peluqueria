import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Instagram, MapPin, Phone, Share2, Store } from 'lucide-react'
import { toast } from 'sonner'
import api, { mensajeError, urlFoto } from '../api'
import Estrellas from '../ui/Estrellas'
import Mosaico from './Mosaico'
import ListaResenas from './ListaResenas'
import FormResena from './FormResena'
import { compartir } from './Estilo'

export default function Local() {
  const { slug } = useParams()
  const [local, setLocal] = useState(null)
  const [resenas, setResenas] = useState([])
  const [tab, setTab] = useState('trabajos')
  const [error, setError] = useState(false)

  const cargar = useCallback(() => {
    api.get(`/locales/${slug}`).then((r) => setLocal(r.data)).catch((e) => { setError(true); toast.error(mensajeError(e)) })
    api.get(`/locales/${slug}/resenas`).then((r) => setResenas(r.data)).catch(() => {})
  }, [slug])
  useEffect(() => { cargar() }, [cargar])

  if (error) return <div className="py-20 text-center text-gray-400">No encontramos este local</div>
  if (!local) return <div className="py-20 text-center text-gray-400">Cargando...</div>
  const ig = local.instagram?.replace(/^@/, '')

  return (
    <>
      <section className="flex flex-col items-center py-8 text-center">
        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-gray-200">
          {local.foto_perfil ? <img src={urlFoto(local.foto_perfil)} alt="" className="h-full w-full object-cover" /> : <Store size={40} className="text-gray-400" />}
        </div>
        <h1 className="mt-4 text-3xl font-bold">{local.nombre}</h1>
        <p className="mt-1 flex items-center gap-1 text-gray-500"><MapPin size={15} /> {[local.direccion, local.zona].filter(Boolean).join(', ') || 'Sin ubicación'}</p>
        <div className="mt-2 flex items-center gap-2">
          <Estrellas valor={local.puntaje} tamano={18} mostrarNumero />
          <span className="text-sm text-gray-400">· {local.cantidad_resenas} reseñas</span>
        </div>
        {local.descripcion && <p className="mt-3 max-w-xl text-gray-700">{local.descripcion}</p>}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {ig && <a href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold hover:bg-gray-200"><Instagram size={16} /> @{ig}</a>}
          {local.telefono && <a href={`tel:${local.telefono}`} className="flex items-center gap-1 rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold hover:bg-gray-200"><Phone size={16} /> Llamar</a>}
          {local.latitud && <a href={`https://www.google.com/maps/search/?api=1&query=${local.latitud},${local.longitud}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold hover:bg-gray-200"><MapPin size={16} /> Cómo llegar</a>}
          <button onClick={() => compartir(local.nombre)} className="flex items-center gap-1 rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold hover:bg-gray-200"><Share2 size={16} /> Compartir</button>
        </div>
      </section>

      <nav className="mb-6 flex justify-center gap-2">
        {[['trabajos', `Trabajos (${local.trabajos.length})`], ['resenas', `Reseñas (${resenas.length})`], ['equipo', 'Equipo']].map(([v, t]) => (
          <button key={v} onClick={() => setTab(v)} className={`border-b-2 px-4 py-2 text-sm font-semibold ${tab === v ? 'border-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'}`}>{t}</button>
        ))}
      </nav>

      {tab === 'trabajos' && <Mosaico items={local.trabajos} mostrarLocal={false} vacio="Este local todavía no publicó trabajos" />}

      {tab === 'resenas' && (
        <div className="mx-auto max-w-2xl">
          <FormResena peluqueros={local.peluqueros} onListo={cargar} />
          <ListaResenas resenas={resenas} mostrarEstilo />
        </div>
      )}

      {tab === 'equipo' && (
        <div className="mx-auto grid max-w-2xl gap-3 sm:grid-cols-2">
          {local.peluqueros.map((p) => (
            <div key={p.id_peluquero} className="flex items-center gap-3 rounded-2xl bg-gray-50 p-4">
              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-gray-200 font-semibold">
                {p.foto ? <img src={urlFoto(p.foto)} alt="" className="h-full w-full object-cover" /> : p.nombre[0]}
              </div>
              <div>
                <p className="font-semibold">{p.nombre} {p.apellido || ''}</p>
                <div className="flex items-center gap-1"><Estrellas valor={p.puntaje} tamano={12} mostrarNumero /><span className="text-xs text-gray-400">({p.cantidad_resenas})</span></div>
              </div>
            </div>
          ))}
          {!local.peluqueros.length && <p className="text-center text-gray-400 sm:col-span-2">Sin peluqueros cargados</p>}
        </div>
      )}
    </>
  )
}
