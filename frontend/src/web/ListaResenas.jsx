import Estrellas from '../ui/Estrellas'

const fecha = (f) => new Date(f).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })

export default function ListaResenas({ resenas, mostrarEstilo = false }) {
  if (!resenas.length) return <p className="py-4 text-sm text-gray-400">Todavía no hay reseñas. ¡Sé el primero!</p>
  return (
    <ul className="divide-y">
      {resenas.map((r) => (
        <li key={r.id_resena} className="flex gap-3 py-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-200 text-sm font-semibold">{r.usuario_nombre?.[0]?.toUpperCase()}</div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2">
              <span className="font-semibold">{r.usuario_nombre}</span>
              <Estrellas valor={r.estrellas} tamano={13} />
              <span className="text-xs text-gray-400">{fecha(r.creado_en)}</span>
            </div>
            <p className="text-xs text-gray-500">
              Lo atendió {r.peluquero_nombre}{mostrarEstilo && r.trabajo_nombre && <> · {r.trabajo_nombre}</>}
            </p>
            {r.comentario && <p className="mt-1 text-sm text-gray-800">{r.comentario}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}
