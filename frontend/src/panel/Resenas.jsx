import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import api, { mensajeError } from '../api'
import Estrellas from '../ui/Estrellas'
import Encabezado from '../ui/Encabezado'

const fecha = (f) => new Date(f).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Resenas() {
  const [datos, setDatos] = useState(null)
  const [filtro, setFiltro] = useState('')

  useEffect(() => { api.get('/panel/resenas').then((r) => setDatos(r.data)).catch((e) => toast.error(mensajeError(e))) }, [])

  const resenas = useMemo(
    () => (datos?.resenas || []).filter((r) => !filtro || String(r.id_peluquero) === filtro),
    [datos, filtro],
  )
  if (!datos) return <p className="text-gray-400">Cargando...</p>

  return (
    <>
      <Encabezado titulo="Reseñas" subtitulo="Lo que dicen tus clientes en la web" />

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="tarjeta p-5">
          <p className="text-sm text-gray-500">Puntaje del local</p>
          <p className="mt-1 text-4xl font-bold">{datos.local?.puntaje ? Number(datos.local.puntaje).toFixed(1) : '—'}</p>
          <Estrellas valor={datos.local?.puntaje} tamano={20} />
          <p className="mt-2 text-xs text-gray-400">Es el promedio de tus peluqueros · {datos.local?.cantidad_resenas || 0} reseñas</p>
        </div>
        <div className="tarjeta p-5 md:col-span-2">
          <p className="mb-3 text-sm text-gray-500">Por peluquero</p>
          <div className="space-y-2">
            {datos.porPeluquero.map((p) => (
              <div key={p.id_peluquero} className="flex items-center justify-between text-sm">
                <span>{p.nombre} {p.apellido || ''}</span>
                <span className="flex items-center gap-2"><Estrellas valor={p.puntaje} mostrarNumero /><span className="w-10 text-right text-xs text-gray-400">({p.cantidad_resenas})</span></span>
              </div>
            ))}
            {!datos.porPeluquero.length && <p className="text-sm text-gray-400">Todavía no cargaste peluqueros</p>}
          </div>
        </div>
      </div>

      <div className="mb-3 flex items-center gap-2">
        <span className="text-sm text-gray-600">Filtrar:</span>
        <select className="input max-w-xs" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="">Todos los peluqueros</option>
          {datos.porPeluquero.map((p) => <option key={p.id_peluquero} value={p.id_peluquero}>{p.nombre}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        {resenas.map((r) => (
          <div key={r.id_resena} className="tarjeta p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{r.usuario_nombre}</span>
                <Estrellas valor={r.estrellas} tamano={14} />
              </div>
              <span className="text-xs text-gray-400">{fecha(r.creado_en)}</span>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Lo atendió <b>{r.peluquero_nombre}</b>{r.trabajo_nombre && <> · Estilo: <b>{r.trabajo_nombre}</b></>}
            </p>
            {r.comentario && <p className="mt-2 text-sm text-gray-700">{r.comentario}</p>}
          </div>
        ))}
        {!resenas.length && <div className="tarjeta py-10 text-center text-gray-400">Todavía no hay reseñas</div>}
      </div>
    </>
  )
}
