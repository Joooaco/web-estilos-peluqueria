import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Scissors } from 'lucide-react'
import { toast } from 'sonner'
import { mensajeError } from '../api'
import { useAuth } from '../auth/AuthContext'

export default function LoginPanel() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ correo: '', pass: '' })
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      const u = await login(form.correo, form.pass)
      if (u.tipo !== 'local') return navigate('/')
      navigate(location.state?.desde || '/panel')
    } catch (err) { toast.error(mensajeError(err)) } finally { setEnviando(false) }
  }

  return (
    <CajaAuth titulo="Panel de locales" subtitulo="Ingresá para administrar tu peluquería">
      <form onSubmit={enviar} className="space-y-4">
        <div><label className="label">Correo</label><input type="email" className="input" required value={form.correo} onChange={(e) => setForm({ ...form, correo: e.target.value })} /></div>
        <div><label className="label">Contraseña</label><input type="password" className="input" required value={form.pass} onChange={(e) => setForm({ ...form, pass: e.target.value })} /></div>
        <button className="btn-primario w-full" disabled={enviando}>{enviando ? 'Ingresando...' : 'Iniciar sesión'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-600">¿Tu local todavía no está? <Link className="text-cyan-700 hover:underline" to="/panel/registro">Registralo gratis</Link></p>
    </CajaAuth>
  )
}

export function CajaAuth({ titulo, subtitulo, children, ancho = 'max-w-sm' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <div className={`w-full ${ancho}`}>
        <Link to="/" className="mb-6 flex items-center justify-center gap-2 text-xl font-bold text-gray-900">
          <Scissors className="text-cyan-600" /> Estilos
        </Link>
        <div className="tarjeta p-6">
          <h1 className="text-xl font-bold">{titulo}</h1>
          {subtitulo && <p className="mb-5 text-sm text-gray-500">{subtitulo}</p>}
          {children}
        </div>
      </div>
    </div>
  )
}
