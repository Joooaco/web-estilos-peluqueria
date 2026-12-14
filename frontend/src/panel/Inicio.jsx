import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Images, Scissors, Star, Calendar, CheckCircle2, Circle } from 'lucide-react'
import api from '../api'
import Estrellas from '../ui/Estrellas'

export default function Inicio() {
  const { local } = useOutletContext()
  const [d, setD] = useState({ trabajos: [], peluqueros: [], resenas: null, turnos: [] })

  useEffect(() => {
    const ahora = new Date()
    const hoy = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`
    Promise.all([
      api.get('/panel/trabajos'), api.get('/panel/peluqueros'), api.get('/panel/resenas'),
      api.get('/panel/turnos', { params: { desde: hoy, hasta: hoy } }),
    ]).then(([t, p, r, tu]) => setD({ trabajos: t.data, peluqueros: p.data, resenas: r.data, turnos: tu.data })).catch(() => {})
  }, [])

  const pasos = [
    { ok: !!local?.latitud, texto: 'Cargá la ubicación del local', to: '/panel/perfil' },
    { ok: d.peluqueros.length > 0, texto: 'Agregá a tus peluqueros', to: '/panel/peluqueros' },
    { ok: d.trabajos.length > 0, texto: 'Publicá tu primer trabajo', to: '/panel/trabajos' },
    { ok: !!local?.instagram, texto: 'Sumá tu Instagram y copiá el link para la bio', to: '/panel/perfil' },
  ]
  const tarjetas = [
    { icono: Images, titulo: 'Trabajos publicados', valor: d.trabajos.length, to: '/panel/trabajos' },
    { icono: Scissors, titulo: 'Peluqueros', valor: d.peluqueros.length, to: '/panel/peluqueros' },
    { icono: Star, titulo: 'Reseñas', valor: d.resenas?.local?.cantidad_resenas || 0, to: '/panel/resenas' },
    { icono: Calendar, titulo: 'Turnos hoy', valor: d.turnos.length, to: '/panel/turnos' },
  ]

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Hola 👋</h1>
        <div className="mt-1 flex items-center gap-2 text-gray-600">
          <span>{local?.nombre}</span>
          <Estrellas valor={local?.puntaje} mostrarNumero />
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tarjetas.map(({ icono: Icono, titulo, valor, to }) => (
          <Link key={titulo} to={to} className="tarjeta flex items-center gap-4 p-4 hover:border-cyan-300">
            <div className="rounded-lg bg-cyan-50 p-3 text-cyan-600"><Icono /></div>
            <div><p className="text-2xl font-bold">{valor}</p><p className="text-xs text-gray-500">{titulo}</p></div>
          </Link>
        ))}
      </div>

      {pasos.some((p) => !p.ok) && (
        <div className="tarjeta mb-6 p-5">
          <p className="mb-3 font-semibold">Para aparecer bien en la web</p>
          <ul className="space-y-2">
            {pasos.map((p) => (
              <li key={p.texto}>
                <Link to={p.to} className={`flex items-center gap-2 text-sm ${p.ok ? 'text-gray-400 line-through' : 'hover:text-cyan-700'}`}>
                  {p.ok ? <CheckCircle2 size={18} className="text-green-500" /> : <Circle size={18} />} {p.texto}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="tarjeta p-5">
        <p className="mb-3 font-semibold">Turnos de hoy</p>
        {d.turnos.length ? (
          <ul className="divide-y text-sm">
            {d.turnos.map((t) => (
              <li key={t.id_turno} className="flex justify-between py-2">
                <span><b>{t.hora.slice(0, 5)}</b> · {t.cliente_nombre || 'Sin cliente'} {t.cliente_apellido || ''}</span>
                <span className="text-gray-500">{t.servicio_nombre || '—'} · {t.peluquero_nombre || '—'}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-gray-400">No hay turnos para hoy</p>}
      </div>
    </>
  )
}
