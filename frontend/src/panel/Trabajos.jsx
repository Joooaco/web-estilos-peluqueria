import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, ImagePlus, X, Images } from 'lucide-react'
import { toast } from 'sonner'
import api, { mensajeError, urlFoto } from '../api'
import { useAuth } from '../auth/AuthContext'
import Modal from '../ui/Modal'
import Confirmar from '../ui/Confirmar'
import Buscador from '../ui/Buscador'
import Encabezado from '../ui/Encabezado'

const VACIO = { nombre: '', estilo_generico: '', descripcion: '', id_peluquero: '', precio_min: '', precio_max: '' }

export default function Trabajos() {
  const { esAdmin } = useAuth()
  const [trabajos, setTrabajos] = useState([])
  const [peluqueros, setPeluqueros] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState(null)
  const [borrando, setBorrando] = useState(null)

  const cargar = () => api.get('/panel/trabajos').then((r) => setTrabajos(r.data)).catch((e) => toast.error(mensajeError(e)))
  useEffect(() => {
    cargar()
    api.get('/panel/peluqueros').then((r) => setPeluqueros(r.data.filter((p) => p.activo)))
  }, [])

  const filtrados = useMemo(() => {
    const q = busqueda.toLowerCase()
    return trabajos.filter((t) => `${t.nombre} ${t.estilo_generico} ${t.peluquero_nombre || ''}`.toLowerCase().includes(q))
  }, [busqueda, trabajos])

  async function eliminar() {
    try {
      await api.delete(`/panel/trabajos/${borrando.id_trabajo}`)
      toast.success('Trabajo eliminado')
      setBorrando(null)
      cargar()
    } catch (e) { toast.error(mensajeError(e)) }
  }

  return (
    <>
      <Encabezado titulo="Trabajos" subtitulo="Tu carrete: cada trabajo aparece en las búsquedas de la web">
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o estilo" />
        {esAdmin && <button className="btn-primario" onClick={() => setEditando({})}><Plus size={16} /> Nuevo trabajo</button>}
      </Encabezado>

      {!filtrados.length ? (
        <div className="tarjeta flex flex-col items-center gap-3 py-16 text-gray-400">
          <Images size={40} />
          <p>{busqueda ? 'Sin resultados' : 'Todavía no publicaste trabajos'}</p>
          {esAdmin && !busqueda && <button className="btn-primario" onClick={() => setEditando({})}>Subir el primero</button>}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {filtrados.map((t) => (
            <div key={t.id_trabajo} className="group tarjeta overflow-hidden">
              <div className="relative aspect-[3/4] bg-gray-200">
                {t.portada && <img src={urlFoto(t.portada)} alt={t.nombre} className="h-full w-full object-cover" />}
                <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">{t.cantidad_fotos} foto{t.cantidad_fotos !== 1 && 's'}</span>
                {esAdmin && (
                  <div className="absolute right-2 top-2 flex gap-1 transition lg:opacity-0 lg:group-hover:opacity-100">
                    <button className="btn-icono bg-white/90" onClick={() => setEditando(t)} aria-label="Editar"><Pencil size={16} /></button>
                    <button className="btn-icono bg-white/90 hover:text-red-600" onClick={() => setBorrando(t)} aria-label="Eliminar"><Trash2 size={16} /></button>
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="truncate font-semibold">{t.nombre}</p>
                <p className="truncate text-xs text-gray-500">#{t.estilo_generico}{t.peluquero_nombre && ` · ${t.peluquero_nombre}`}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {editando && (
        <FormTrabajo
          trabajo={editando}
          peluqueros={peluqueros}
          onCerrar={() => setEditando(null)}
          onGuardado={() => { setEditando(null); cargar() }}
        />
      )}

      <Confirmar
        abierto={!!borrando}
        mensaje={`¿Eliminar "${borrando?.nombre}" y todas sus fotos? Las reseñas se conservan.`}
        onCerrar={() => setBorrando(null)}
        onConfirmar={eliminar}
      />
    </>
  )
}

function FormTrabajo({ trabajo, peluqueros, onCerrar, onGuardado }) {
  const esNuevo = !trabajo.id_trabajo
  const [form, setForm] = useState(VACIO)
  const [fotosActuales, setFotosActuales] = useState([])
  const [nuevas, setNuevas] = useState([]) // File[]
  const [guardando, setGuardando] = useState(false)
  const [estilos, setEstilos] = useState([])

  useEffect(() => {
    if (!esNuevo) {
      api.get(`/panel/trabajos/${trabajo.id_trabajo}`).then((r) => {
        const t = r.data
        setForm(Object.fromEntries(Object.keys(VACIO).map((k) => [k, t[k] ?? ''])))
        setFotosActuales(t.fotos)
      })
    }
    api.get('/estilos').then((r) => setEstilos(r.data.map((e) => e.estilo)))
  }, [])

  const previews = useMemo(() => nuevas.map((f) => URL.createObjectURL(f)), [nuevas])
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews])

  function agregarArchivos(e) {
    const archivos = [...e.target.files]
    const total = fotosActuales.length + nuevas.length + archivos.length
    if (total > 10) toast.warning('Máximo 10 fotos por trabajo')
    setNuevas([...nuevas, ...archivos].slice(0, 10 - fotosActuales.length))
    e.target.value = ''
  }

  async function borrarFotoActual(foto) {
    if (fotosActuales.length + nuevas.length <= 1) return toast.warning('El trabajo tiene que tener al menos una foto')
    try {
      await api.delete(`/panel/trabajos/${trabajo.id_trabajo}/fotos/${foto.id_foto}`)
      setFotosActuales(fotosActuales.filter((f) => f.id_foto !== foto.id_foto))
    } catch (e) { toast.error(mensajeError(e)) }
  }

  async function guardar(e) {
    e.preventDefault()
    if (esNuevo && !nuevas.length) return toast.warning('Subí al menos una foto')
    const datos = new FormData()
    Object.entries(form).forEach(([k, v]) => datos.append(k, v ?? ''))
    nuevas.forEach((f) => datos.append('fotos', f))
    setGuardando(true)
    try {
      if (esNuevo) await api.post('/panel/trabajos', datos)
      else await api.put(`/panel/trabajos/${trabajo.id_trabajo}`, datos)
      toast.success(esNuevo ? 'Trabajo publicado' : 'Trabajo actualizado')
      onGuardado()
    } catch (err) { toast.error(mensajeError(err)) } finally { setGuardando(false) }
  }

  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })

  return (
    <Modal abierto titulo={esNuevo ? 'Nuevo trabajo' : 'Editar trabajo'} onCerrar={onCerrar} ancho="max-w-2xl">
      <form onSubmit={guardar} className="space-y-4">
        <div>
          <label className="label">Fotos * <span className="font-normal text-gray-400">(la primera es la portada, máximo 10)</span></label>
          <div className="flex flex-wrap gap-2">
            {fotosActuales.map((f) => (
              <div key={f.id_foto} className="relative h-24 w-20">
                <img src={urlFoto(f.url)} className="h-full w-full rounded object-cover" alt="" />
                <button type="button" onClick={() => borrarFotoActual(f)} className="absolute -right-1 -top-1 rounded-full bg-red-600 p-0.5 text-white" aria-label="Quitar foto"><X size={12} /></button>
              </div>
            ))}
            {previews.map((src, i) => (
              <div key={src} className="relative h-24 w-20">
                <img src={src} className="h-full w-full rounded object-cover ring-2 ring-cyan-400" alt="" />
                <button type="button" onClick={() => setNuevas(nuevas.filter((_, j) => j !== i))} className="absolute -right-1 -top-1 rounded-full bg-red-600 p-0.5 text-white" aria-label="Quitar foto"><X size={12} /></button>
              </div>
            ))}
            {fotosActuales.length + nuevas.length < 10 && (
              <label className="flex h-24 w-20 cursor-pointer flex-col items-center justify-center rounded border-2 border-dashed border-gray-300 text-xs text-gray-400 hover:border-cyan-400 hover:text-cyan-600">
                <ImagePlus size={20} /> Agregar
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={agregarArchivos} />
              </label>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Nombre del trabajo *</label>
            <input className="input" required placeholder="Ej: Fade con diseño" {...campo('nombre')} />
          </div>
          <div>
            <label className="label">Estilo genérico * <span className="font-normal text-gray-400">(por esto te encuentran)</span></label>
            <input className="input" required list="estilos" placeholder="Ej: fade, mullet, rulos" {...campo('estilo_generico')} />
            <datalist id="estilos">{estilos.map((e) => <option key={e} value={e} />)}</datalist>
          </div>
          <div>
            <label className="label">Peluquero</label>
            <select className="input" {...campo('id_peluquero')}>
              <option value="">Sin asignar</option>
              {peluqueros.map((p) => <option key={p.id_peluquero} value={p.id_peluquero}>{p.nombre} {p.apellido || ''}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Rango de precio <span className="font-normal text-gray-400">(opcional)</span></label>
            <div className="flex items-center gap-2">
              <input className="input" type="number" min="0" placeholder="Desde" {...campo('precio_min')} />
              <input className="input" type="number" min="0" placeholder="Hasta" {...campo('precio_max')} />
            </div>
          </div>
        </div>
        <div>
          <label className="label">Descripción</label>
          <textarea className="input" rows={3} {...campo('descripcion')} />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <button className="btn-primario" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar'}</button>
        </div>
      </form>
    </Modal>
  )
}
