import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { mensajeError } from '../api'
import { useAuth } from '../auth/AuthContext'
import Modal from '../ui/Modal'
import { useWeb } from './WebContext'

export default function ModalAuth() {
  const { modalAuth, setModalAuth } = useWeb()
  const { login, registrar } = useAuth()
  const [form, setForm] = useState({ nombre: '', correo: '', pass: '' })
  const [enviando, setEnviando] = useState(false)
  const esLogin = modalAuth === 'login'
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      const u = esLogin ? await login(form.correo, form.pass) : await registrar(form)
      toast.success(`¡Hola, ${u.nombre}!`)
      setModalAuth(null)
      setForm({ nombre: '', correo: '', pass: '' })
    } catch (err) { toast.error(mensajeError(err)) } finally { setEnviando(false) }
  }

  return (
    <Modal abierto={!!modalAuth} titulo={esLogin ? 'Iniciar sesión' : 'Crear cuenta'} onCerrar={() => setModalAuth(null)} ancho="max-w-sm">
      <p className="mb-4 text-sm text-gray-500">
        {esLogin ? 'Ingresá para guardar estilos y dejar reseñas.' : 'Creá tu cuenta para guardar estilos y dejar reseñas.'}
      </p>
      <form onSubmit={enviar} className="space-y-3">
        {!esLogin && <div><label className="label">Nombre</label><input className="input" required {...campo('nombre')} /></div>}
        <div><label className="label">Correo</label><input type="email" className="input" required {...campo('correo')} /></div>
        <div><label className="label">Contraseña</label><input type="password" className="input" required minLength={esLogin ? undefined : 6} {...campo('pass')} /></div>
        <button className="btn w-full rounded-full bg-rose-600 py-2.5 text-white hover:bg-rose-700" disabled={enviando}>
          {enviando ? 'Un momento...' : esLogin ? 'Iniciar sesión' : 'Registrarme'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-600">
        {esLogin ? '¿No tenés cuenta? ' : '¿Ya tenés cuenta? '}
        <button className="font-semibold text-rose-600 hover:underline" onClick={() => setModalAuth(esLogin ? 'registro' : 'login')}>
          {esLogin ? 'Registrate' : 'Iniciá sesión'}
        </button>
      </p>
      <p className="mt-2 text-center text-xs text-gray-400">
        ¿Tenés una peluquería? <Link to="/panel/login" onClick={() => setModalAuth(null)} className="hover:underline">Entrá al panel de locales</Link>
      </p>
    </Modal>
  )
}
