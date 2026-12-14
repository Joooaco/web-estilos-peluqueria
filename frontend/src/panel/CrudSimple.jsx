import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import api, { mensajeError } from '../api'
import { useAuth } from '../auth/AuthContext'
import Modal from '../ui/Modal'
import Confirmar from '../ui/Confirmar'
import Buscador from '../ui/Buscador'
import Encabezado from '../ui/Encabezado'

/**
 * Pantalla de alta, baja y modificación para tablas simples (clientes, servicios, peluqueros).
 * columnas: [{ campo, titulo, render? }]   campos: [{ campo, titulo, tipo?, requerido? }]
 */
export default function CrudSimple({ titulo, subtitulo, ruta, idCampo, singular, columnas, campos, textoVacio }) {
  const { esAdmin } = useAuth()
  const [filas, setFilas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState(null) // null = cerrado, {} = nuevo, fila = editar
  const [borrando, setBorrando] = useState(null)
  const [form, setForm] = useState({})

  const cargar = () => api.get(ruta).then((r) => setFilas(r.data)).catch((e) => toast.error(mensajeError(e))).finally(() => setCargando(false))
  useEffect(() => { cargar() }, [ruta])

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return filas
    return filas.filter((f) => columnas.some((c) => String(f[c.campo] ?? '').toLowerCase().includes(q)))
  }, [busqueda, filas, columnas])

  function abrir(fila) {
    setEditando(fila || {})
    setForm(Object.fromEntries(campos.map((c) => [c.campo, fila?.[c.campo] ?? ''])))
  }

  async function guardar(e) {
    e.preventDefault()
    try {
      if (editando[idCampo]) await api.put(`${ruta}/${editando[idCampo]}`, form)
      else await api.post(ruta, form)
      toast.success(`${singular} ${editando[idCampo] ? 'actualizado' : 'creado'}`)
      setEditando(null)
      cargar()
    } catch (err) { toast.error(mensajeError(err)) }
  }

  async function eliminar() {
    try {
      await api.delete(`${ruta}/${borrando[idCampo]}`)
      toast.success(`${singular} eliminado`)
      setBorrando(null)
      cargar()
    } catch (err) { toast.error(mensajeError(err)) }
  }

  return (
    <>
      <Encabezado titulo={titulo} subtitulo={subtitulo}>
        <Buscador valor={busqueda} onChange={setBusqueda} />
        {esAdmin && <button className="btn-primario" onClick={() => abrir(null)}><Plus size={16} /> Agregar</button>}
      </Encabezado>

      <div className="tarjeta overflow-x-auto">
        <table className="tabla">
          <thead>
            <tr>
              {columnas.map((c) => <th key={c.campo}>{c.titulo}</th>)}
              {esAdmin && <th className="w-24 text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {cargando && <tr><td colSpan={99} className="py-8 text-center text-gray-400">Cargando...</td></tr>}
            {!cargando && !filtradas.length && (
              <tr><td colSpan={99} className="py-8 text-center text-gray-400">{busqueda ? 'Sin resultados' : textoVacio}</td></tr>
            )}
            {filtradas.map((f) => (
              <tr key={f[idCampo]} className="hover:bg-gray-50">
                {columnas.map((c) => <td key={c.campo}>{c.render ? c.render(f) : (f[c.campo] ?? '—')}</td>)}
                {esAdmin && (
                  <td className="text-right">
                    <button className="btn-icono" onClick={() => abrir(f)} aria-label="Editar"><Pencil size={16} /></button>
                    <button className="btn-icono hover:text-red-600" onClick={() => setBorrando(f)} aria-label="Eliminar"><Trash2 size={16} /></button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        abierto={!!editando}
        titulo={editando?.[idCampo] ? `Modificar ${singular.toLowerCase()}` : `Agregar ${singular.toLowerCase()}`}
        onCerrar={() => setEditando(null)}
      >
        <form onSubmit={guardar} className="space-y-3">
          {campos.map((c) => (
            <div key={c.campo}>
              <label className="label">{c.titulo}{c.requerido && ' *'}</label>
              {c.tipo === 'checkbox' ? (
                <input type="checkbox" checked={form[c.campo] === '' || !!Number(form[c.campo])} onChange={(e) => setForm({ ...form, [c.campo]: e.target.checked ? 1 : 0 })} />
              ) : (
                <input
                  className="input" type={c.tipo || 'text'} required={c.requerido} step={c.tipo === 'number' ? 'any' : undefined}
                  value={form[c.campo] ?? ''} onChange={(e) => setForm({ ...form, [c.campo]: e.target.value })}
                />
              )}
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secundario" onClick={() => setEditando(null)}>Cancelar</button>
            <button className="btn-primario">Guardar</button>
          </div>
        </form>
      </Modal>

      <Confirmar
        abierto={!!borrando}
        mensaje={`¿Seguro que querés eliminar "${borrando?.nombre}"?`}
        onCerrar={() => setBorrando(null)}
        onConfirmar={eliminar}
      />
    </>
  )
}
