import { useEffect, useState } from 'react'
import api from '../api'
import CrudSimple from './CrudSimple'
import Estrellas from '../ui/Estrellas'

export default function Peluqueros() {
  const [puntajes, setPuntajes] = useState({})
  useEffect(() => {
    api.get('/panel/resenas').then((r) => {
      setPuntajes(Object.fromEntries(r.data.porPeluquero.map((p) => [p.id_peluquero, p])))
    }).catch(() => {})
  }, [])

  return (
    <CrudSimple
      titulo="Peluqueros"
      subtitulo="Los usuarios puntúan a cada peluquero, y el puntaje del local es el promedio de todos"
      singular="Peluquero" ruta="/panel/peluqueros" idCampo="id_peluquero"
      textoVacio="Agregá a tu equipo para poder asignarle trabajos y recibir reseñas"
      columnas={[
        { campo: 'nombre', titulo: 'Nombre', render: (f) => `${f.nombre} ${f.apellido || ''}` },
        { campo: 'telefono', titulo: 'Teléfono' },
        { campo: 'puntaje', titulo: 'Puntaje', render: (f) => {
          const p = puntajes[f.id_peluquero]
          return <span className="flex items-center gap-2"><Estrellas valor={p?.puntaje} mostrarNumero /><span className="text-xs text-gray-400">({p?.cantidad_resenas || 0})</span></span>
        } },
        { campo: 'activo', titulo: 'Estado', render: (f) => (
          <span className={`rounded-full px-2 py-0.5 text-xs ${f.activo ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>
            {f.activo ? 'Activo' : 'Inactivo'}
          </span>
        ) },
      ]}
      campos={[
        { campo: 'nombre', titulo: 'Nombre', requerido: true },
        { campo: 'apellido', titulo: 'Apellido' },
        { campo: 'telefono', titulo: 'Teléfono', tipo: 'tel' },
        { campo: 'correo', titulo: 'Correo', tipo: 'email' },
        { campo: 'activo', titulo: 'Activo (aparece en la web)', tipo: 'checkbox' },
      ]}
    />
  )
}
