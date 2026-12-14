import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Heart, Share2, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import api, { mensajeError, urlFoto } from '../api'
import Estrellas from '../ui/Estrellas'
import { useWeb } from './WebContext'
import FormResena from './FormResena'
import ListaResenas from './ListaResenas'
import Mosaico from './Mosaico'
import useBusqueda from './useBusqueda'

const pesos = (n) => `$${Number(n).toLocaleString('es-AR')}`

export function compartir(titulo) {
  const url = window.location.href
  if (navigator.share) navigator.share({ title: titulo, url }).catch(() => {})
  else navigator.clipboard.writeText(url).then(() => toast.success('Link copiado'))
}

export default function Estilo() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { favoritos, alternarFavorito } = useWeb()
  const [t, setT] = useState(null)
  const [fotoActiva, setFotoActiva] = useState(0)

  const cargar = useCallback(() => {
    api.get(`/trabajos/${id}`).then((r) => setT(r.data)).catch((e) => { toast.error(mensajeError(e)); navigate('/') })
  }, [id])
  useEffect(() => { cargar(); setFotoActiva(0); window.scrollTo(0, 0) }, [cargar])

  if (!t) return <div className="py-20 text-center text-gray-400">Cargando...</div>
  const guardado = favoritos.has(t.id_trabajo)
  const precio = t.precio_min && t.precio_max ? `${pesos(t.precio_min)} a ${pesos(t.precio_max)}`
    : t.precio_min ? `Desde ${pesos(t.precio_min)}` : t.precio_max ? `Hasta ${pesos(t.precio_max)}` : null

  return (
    <>
      <div className="py-4">
        <button onClick={() => navigate(-1)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100" aria-label="Volver"><ArrowLeft /></button>
      </div>
      <article className="mx-auto max-w-5xl overflow-hidden rounded-3xl shadow-[0_1px_20px_rgba(0,0,0,0.1)]">
        {/* Encabezado: local (link al perfil) y ubicación */}
        <header className="flex items-center justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            <Link to={`/local/${t.local_slug}`} className="text-lg font-bold hover:underline">{t.local_nombre}</Link>
            <p className="flex items-center gap-1 truncate text-sm text-gray-500">
              <MapPin size={13} /> {[t.direccion, t.zona].filter(Boolean).join(', ') || 'Sin ubicación'}
              <span className="ml-2"><Estrellas valor={t.puntaje_local} tamano={12} /></span>
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => compartir(t.nombre)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100" aria-label="Compartir"><Share2 size={18} /></button>
            <button onClick={() => alternarFavorito(t.id_trabajo)}
              className={`flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold ${guardado ? 'bg-gray-900 text-white' : 'bg-rose-600 text-white hover:bg-rose-700'}`}>
              <Heart size={15} className={guardado ? 'fill-white' : ''} /> {guardado ? 'Guardado' : 'Guardar'}
            </button>
          </div>
        </header>

        <div className="grid md:grid-cols-2">
          {/* Fotos */}
          <div className="bg-gray-50 p-4">
            <img src={urlFoto(t.fotos[fotoActiva]?.url)} alt={t.nombre} className="max-h-[70vh] w-full rounded-2xl object-cover" />
            {t.fotos.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {t.fotos.map((f, i) => (
                  <button key={f.id_foto} onClick={() => setFotoActiva(i)} className={`h-16 w-14 shrink-0 overflow-hidden rounded-lg ${i === fotoActiva ? 'ring-2 ring-gray-900' : 'opacity-70'}`}>
                    <img src={urlFoto(f.url)} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Datos: cómo lo llama el local, peluquero, precio, reseñas */}
          <div className="flex flex-col p-6">
            <h1 className="text-3xl font-bold">{t.nombre}</h1>
            <Link to={`/buscar?q=${encodeURIComponent(t.estilo_generico)}&modo=general`} className="mt-1 text-sm capitalize text-gray-500 hover:underline">#{t.estilo_generico}</Link>
            {t.descripcion && <p className="mt-4 text-gray-700">{t.descripcion}</p>}

            <dl className="mt-5 space-y-3 text-sm">
              {t.peluquero_nombre && (
                <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
                  <dt className="text-gray-500">Peluquero</dt>
                  <dd className="flex items-center gap-2 font-semibold">{t.peluquero_nombre} {t.peluquero_apellido || ''} <Estrellas valor={t.puntaje_peluquero} tamano={12} /></dd>
                </div>
              )}
              {precio && (
                <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
                  <dt className="text-gray-500">Precio</dt><dd className="font-semibold">{precio}</dd>
                </div>
              )}
            </dl>

            <h2 className="mt-6 font-bold">Reseñas de este estilo <span className="font-normal text-gray-400">({t.resenas.length})</span></h2>
            <div className="max-h-80 overflow-y-auto"><ListaResenas resenas={t.resenas} /></div>
            <div className="mt-auto pt-4">
              <FormResena peluqueros={t.peluqueros} idPeluquero={t.id_peluquero} idTrabajo={t.id_trabajo} onListo={cargar} />
            </div>
          </div>
        </div>
      </article>

      <Similares estilo={t.estilo_generico} actual={t.id_trabajo} />
    </>
  )
}

function Similares({ estilo, actual }) {
  const { items, cargando } = useBusqueda({ q: estilo, modo: 'general' })
  const otros = items.filter((i) => i.id_trabajo !== actual)
  if (!cargando && !otros.length) return null
  return (
    <section className="mt-12">
      <h2 className="mb-4 text-center text-xl font-bold">Más estilos parecidos</h2>
      <Mosaico items={otros} cargando={cargando} />
    </section>
  )
}
