import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { mensajeError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { CajaAuth } from './LoginPanel'

export default function RegistroLocal() {
  const { registrarLocal } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ nombre: '', apellido: '', correo: '', pass: '', local: { nombre: '', direccion: '', zona: '', instagram: '' } })
  const [enviando, setEnviando] = useState(false)
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  const campoLocal = (k) => ({ value: form.local[k], onChange: (e) => setForm({ ...form, local: { ...form.local, [k]: e.target.value } }) })

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      await registrarLocal(form)
      toast.success('¡Listo! Tu local ya está creado')
      navigate('/panel')
    } catch (err) { toast.error(mensajeError(err)) } finally { setEnviando(false) }
  }

  return (
    <CajaAuth titulo="Registrar mi local" subtitulo="Publicá tus trabajos y recibí reseñas" ancho="max-w-lg">
      <form onSubmit={enviar} className="space-y-4">
        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm font-semibold text-gray-500">El local</legend>
          <div><label className="label">Nombre del local *</label><input className="input" required {...campoLocal('nombre')} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">Dirección</label><input className="input" {...campoLocal('direccion')} /></div>
            <div><label className="label">Zona / barrio</label><input className="input" {...campoLocal('zona')} /></div>
          </div>
          <div><label className="label">Instagram</label><input className="input" placeholder="@milocal" {...campoLocal('instagram')} /></div>
        </fieldset>
        <fieldset className="space-y-3 border-t pt-4">
          <legend className="mb-1 text-sm font-semibold text-gray-500">Tu cuenta (administrador)</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">Nombre *</label><input className="input" required {...campo('nombre')} /></div>
            <div><label className="label">Apellido</label><input className="input" {...campo('apellido')} /></div>
          </div>
          <div><label className="label">Correo *</label><input type="email" className="input" required {...campo('correo')} /></div>
          <div><label className="label">Contraseña * (mínimo 6)</label><input type="password" className="input" minLength={6} required {...campo('pass')} /></div>
        </fieldset>
        <button className="btn-primario w-full" disabled={enviando}>{enviando ? 'Creando...' : 'Crear mi local'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-600">¿Ya tenés cuenta? <Link className="text-cyan-700 hover:underline" to="/panel/login">Iniciá sesión</Link></p>
    </CajaAuth>
  )
}
