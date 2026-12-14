import { useState } from 'react'
import { toast } from 'sonner'
import api, { mensajeError } from '../api'
import { useAuth } from '../auth/AuthContext'
import Estrellas from '../ui/Estrellas'
import { useWeb } from './WebContext'

// Reseña: 1 a 5 estrellas, qué peluquero te atendió y un comentario opcional
export default function FormResena({ peluqueros, idPeluquero, idTrabajo, onListo }) {
  const { usuario } = useAuth()
  const { requiereCliente, setModalAuth } = useWeb()
  const [form, setForm] = useState({ id_peluquero: idPeluquero || '', estrellas: 0, comentario: '' })
  const [enviando, setEnviando] = useState(false)

  if (!usuario) {
    return (
      <div className="rounded-2xl bg-gray-50 p-4 text-center text-sm text-gray-600">
        <button className="font-semibold text-rose-600 hover:underline" onClick={() => setModalAuth('login')}>Iniciá sesión</button> para dejar tu reseña
      </div>
    )
  }

  async function enviar(e) {
    e.preventDefault()
    if (!requiereCliente()) return
    if (!form.id_peluquero) return toast.warning('Elegí qué peluquero te atendió')
    if (!form.estrellas) return toast.warning('Elegí de 1 a 5 estrellas')
    setEnviando(true)
    try {
      await api.post('/resenas', { ...form, id_trabajo: idTrabajo || null })
      toast.success('¡Gracias por tu reseña!')
      setForm({ id_peluquero: idPeluquero || '', estrellas: 0, comentario: '' })
      onListo?.()
    } catch (err) { toast.error(mensajeError(err)) } finally { setEnviando(false) }
  }

  return (
    <form onSubmit={enviar} className="space-y-3 rounded-2xl bg-gray-50 p-4">
      <p className="font-semibold">Dejá tu reseña</p>
      <div className="flex flex-wrap items-center gap-3">
        <Estrellas valor={form.estrellas} onChange={(n) => setForm({ ...form, estrellas: n })} tamano={26} />
        <select className="input max-w-[14rem] bg-white" value={form.id_peluquero} onChange={(e) => setForm({ ...form, id_peluquero: e.target.value })}>
          <option value="">¿Quién te atendió?</option>
          {peluqueros.map((p) => <option key={p.id_peluquero} value={p.id_peluquero}>{p.nombre} {p.apellido || ''}</option>)}
        </select>
      </div>
      <textarea className="input bg-white" rows={2} placeholder="Contá cómo te fue (opcional)" value={form.comentario}
        onChange={(e) => setForm({ ...form, comentario: e.target.value })} />
      <div className="flex justify-end">
        <button className="rounded-full bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50" disabled={enviando}>
          {enviando ? 'Enviando...' : 'Publicar'}
        </button>
      </div>
    </form>
  )
}
