import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import api, { mensajeError } from '../api'
import { useAuth } from '../auth/AuthContext'
import Estrellas from '../ui/Estrellas'
import Modal from '../ui/Modal'
import Confirmar from '../ui/Confirmar'
import Mosaico from './Mosaico'
import { useWeb } from './WebContext'

const fecha = (f) => new Date(f).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })

export default function MiPerfil() {
  const { usuario } = useAuth()
  const { favoritos } = useWeb()
  const [tab, setTab] = useState('guardados')
  const [guardados, setGuardados] = useState([])
  const [resenas, setResenas] = useState([])
  const [editando, setEditando] = useState(null)
  const [borrando, setBorrando] = useState(null)

  const cargarResenas = () => api.get('/resenas/mias').then((r) => setResenas(r.data)).catch((e) => toast.error(mensajeError(e)))
  useEffect(() => { cargarResenas() }, [])
  // Se recarga cuando guarda o quita un favorito
  useEffect(() => { api.get('/favoritos').then((r) => setGuardados(r.data)).catch(() => {}) }, [favoritos])

  async function guardarEdicion(e) {
    e.preventDefault()
    try { await api.put(`/resenas/${editando.id_resena}`, editando); toast.success('Reseña actualizada'); setEditando(null); cargarResenas() } catch (err) { toast.error(mensajeError(err)) }
  }
  async function eliminar() {
    try { await api.delete(`/resenas/${borrando.id_resena}`); toast.success('Reseña eliminada'); setBorrando(null); cargarResenas() } catch (err) { toast.error(mensajeError(err)) }
  }

  return (
    <>
      <section className="flex flex-col items-center py-8 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gray-200 text-4xl font-semibold">{usuario.nombre[0].toUpperCase()}</div>
        <h1 className="mt-3 text-3xl font-bold">{usuario.nombre}</h1>
        <p className="text-sm text-gray-500">{guardados.length} guardados · {resenas.length} reseñas</p>
      </section>

      <nav className="mb-6 flex justify-center gap-2">
        {[['guardados', 'Guardados'], ['resenas', 'Mis reseñas']].map(([v, t]) => (
          <button key={v} onClick={() => setTab(v)} className={`border-b-2 px-4 py-2 text-sm font-semibold ${tab === v ? 'border-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'}`}>{t}</button>
        ))}
      </nav>

      {tab === 'guardados' && <Mosaico items={guardados} vacio={<>Todavía no guardaste estilos. <Link to="/" className="font-semibold text-rose-600">Explorá</Link></>} />}

      {tab === 'resenas' && (
        <div className="mx-auto max-w-2xl space-y-3">
          {resenas.map((r) => (
            <div key={r.id_resena} className="rounded-2xl bg-gray-50 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link to={`/local/${r.local_slug}`} className="font-semibold hover:underline">{r.local_nombre}</Link>
                  <p className="text-xs text-gray-500">
                    Te atendió {r.peluquero_nombre}
                    {r.id_trabajo && <> · <Link to={`/estilo/${r.id_trabajo}`} className="hover:underline">{r.trabajo_nombre}</Link></>}
                    {' · '}{fecha(r.creado_en)}
                  </p>
                </div>
                <div className="flex shrink-0">
                  <button className="btn-icono" onClick={() => setEditando({ ...r })} aria-label="Editar"><Pencil size={15} /></button>
                  <button className="btn-icono hover:text-red-600" onClick={() => setBorrando(r)} aria-label="Eliminar"><Trash2 size={15} /></button>
                </div>
              </div>
              <div className="mt-2"><Estrellas valor={r.estrellas} tamano={15} /></div>
              {r.comentario && <p className="mt-1 text-sm text-gray-800">{r.comentario}</p>}
            </div>
          ))}
          {!resenas.length && <p className="py-10 text-center text-gray-400">Todavía no dejaste reseñas</p>}
        </div>
      )}

      <Modal abierto={!!editando} titulo="Editar reseña" onCerrar={() => setEditando(null)}>
        {editando && (
          <form onSubmit={guardarEdicion} className="space-y-3">
            <Estrellas valor={editando.estrellas} onChange={(n) => setEditando({ ...editando, estrellas: n })} tamano={26} />
            <textarea className="input" rows={3} value={editando.comentario || ''} onChange={(e) => setEditando({ ...editando, comentario: e.target.value })} />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secundario" onClick={() => setEditando(null)}>Cancelar</button>
              <button className="btn rounded-full bg-rose-600 text-white hover:bg-rose-700">Guardar</button>
            </div>
          </form>
        )}
      </Modal>
      <Confirmar abierto={!!borrando} mensaje="¿Eliminar esta reseña?" onCerrar={() => setBorrando(null)} onConfirmar={eliminar} />
    </>
  )
}
