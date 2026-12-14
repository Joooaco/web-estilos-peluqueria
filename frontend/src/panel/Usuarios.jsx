import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import api, { mensajeError } from '../api'
import { useAuth } from '../auth/AuthContext'
import Modal from '../ui/Modal'
import Confirmar from '../ui/Confirmar'
import Encabezado from '../ui/Encabezado'

const VACIO = { nombre: '', apellido: '', correo: '', pass: '', rol: 'lectura' }

export default function Usuarios() {
  const { usuario, esAdmin } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [nuevo, setNuevo] = useState(null)
  const [borrando, setBorrando] = useState(null)

  const cargar = () => api.get('/panel/usuarios').then((r) => setUsuarios(r.data)).catch((e) => toast.error(mensajeError(e)))
  useEffect(() => { cargar() }, [])

  async function crear(e) {
    e.preventDefault()
    try { await api.post('/panel/usuarios', nuevo); toast.success('Usuario creado'); setNuevo(null); cargar() } catch (err) { toast.error(mensajeError(err)) }
  }
  async function eliminar() {
    try { await api.delete(`/panel/usuarios/${borrando.id_usuario}`); toast.success('Usuario eliminado'); setBorrando(null); cargar() } catch (err) { toast.error(mensajeError(err)) }
  }
  const campo = (k) => ({ value: nuevo[k], onChange: (e) => setNuevo({ ...nuevo, [k]: e.target.value }) })

  return (
    <>
      <Encabezado titulo="Usuarios" subtitulo="Quiénes pueden entrar a este panel. Admin puede modificar todo; solo lectura, únicamente ver.">
        {esAdmin && <button className="btn-primario" onClick={() => setNuevo(VACIO)}><Plus size={16} /> Agregar</button>}
      </Encabezado>
      <div className="tarjeta overflow-x-auto">
        <table className="tabla">
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th>{esAdmin && <th />}</tr></thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id_usuario}>
                <td>{u.nombre} {u.apellido || ''}{u.id_usuario === usuario.id_usuario && <span className="ml-2 text-xs text-gray-400">(vos)</span>}</td>
                <td>{u.correo}</td>
                <td><span className={`rounded-full px-2 py-0.5 text-xs ${u.rol === 'admin' ? 'bg-cyan-100 text-cyan-800' : 'bg-gray-100 text-gray-600'}`}>{u.rol === 'admin' ? 'Admin' : 'Solo lectura'}</span></td>
                {esAdmin && (
                  <td className="text-right">
                    {u.id_usuario !== usuario.id_usuario && (
                      <button className="btn-icono hover:text-red-600" onClick={() => setBorrando(u)} aria-label="Eliminar"><Trash2 size={16} /></button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal abierto={!!nuevo} titulo="Agregar usuario" onCerrar={() => setNuevo(null)}>
        {nuevo && (
          <form onSubmit={crear} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Nombre *</label><input className="input" required {...campo('nombre')} /></div>
              <div><label className="label">Apellido</label><input className="input" {...campo('apellido')} /></div>
            </div>
            <div><label className="label">Correo *</label><input type="email" className="input" required {...campo('correo')} /></div>
            <div><label className="label">Contraseña * (mínimo 6)</label><input type="password" className="input" minLength={6} required {...campo('pass')} /></div>
            <div>
              <label className="label">Rol</label>
              <select className="input" {...campo('rol')}><option value="lectura">Solo lectura</option><option value="admin">Admin</option></select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secundario" onClick={() => setNuevo(null)}>Cancelar</button>
              <button className="btn-primario">Crear</button>
            </div>
          </form>
        )}
      </Modal>
      <Confirmar abierto={!!borrando} mensaje={`¿Quitarle el acceso a ${borrando?.nombre}?`} onCerrar={() => setBorrando(null)} onConfirmar={eliminar} />
    </>
  )
}
