import { useCallback, useEffect, useState } from 'react'
import { Calendar, momentLocalizer } from 'react-big-calendar'
import moment from 'moment'
import 'moment/dist/locale/es' // con Vite hay que importar el idioma desde dist
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import api, { mensajeError } from '../api'
import { useAuth } from '../auth/AuthContext'
import Modal from '../ui/Modal'
import Encabezado from '../ui/Encabezado'

moment.locale('es')
const localizer = momentLocalizer(moment)
const DURACION_MIN = 45 // duración que se muestra en el calendario

const MENSAJES = {
  today: 'Hoy', previous: '‹', next: '›', month: 'Mes', week: 'Semana', day: 'Día', agenda: 'Agenda',
  date: 'Fecha', time: 'Hora', event: 'Turno', noEventsInRange: 'No hay turnos en este rango', showMore: (n) => `+${n} más`,
}

export default function Turnos() {
  const { esAdmin } = useAuth()
  const [turnos, setTurnos] = useState([])
  const [opciones, setOpciones] = useState({ clientes: [], peluqueros: [], servicios: [] })
  const [editando, setEditando] = useState(null)
  const [vista, setVista] = useState('week')
  const [fecha, setFecha] = useState(new Date())

  const cargar = useCallback(() => {
    api.get('/panel/turnos').then((r) => setTurnos(r.data.map((t) => {
      const inicio = moment(`${t.fecha} ${t.hora}`, 'YYYY-MM-DD HH:mm:ss').toDate()
      return { ...t, start: inicio, end: moment(inicio).add(DURACION_MIN, 'minutes').toDate(),
        title: `${t.cliente_nombre || 'Sin cliente'} · ${t.servicio_nombre || ''}${t.peluquero_nombre ? ` (${t.peluquero_nombre})` : ''}` }
    }))).catch((e) => toast.error(mensajeError(e)))
  }, [])

  useEffect(() => {
    cargar()
    Promise.all([api.get('/panel/clientes'), api.get('/panel/peluqueros'), api.get('/panel/servicios')])
      .then(([c, p, s]) => setOpciones({ clientes: c.data, peluqueros: p.data.filter((x) => x.activo), servicios: s.data }))
  }, [cargar])

  const nuevo = (inicio = new Date()) => esAdmin && setEditando({
    fecha: moment(inicio).format('YYYY-MM-DD'), hora: moment(inicio).format('HH:mm'), id_cliente: '', id_peluquero: '', id_servicio: '',
  })

  return (
    <>
      <Encabezado titulo="Turnos" subtitulo="Hacé clic en un horario libre para agendar, o en un turno para modificarlo">
        {esAdmin && <button className="btn-primario" onClick={() => nuevo()}><Plus size={16} /> Nuevo turno</button>}
      </Encabezado>
      <div className="tarjeta h-[70vh] p-3">
        <Calendar
          localizer={localizer} events={turnos} messages={MENSAJES} culture="es"
          view={vista} onView={setVista} date={fecha} onNavigate={setFecha}
          views={['month', 'week', 'day', 'agenda']} min={new Date(0, 0, 0, 8)} max={new Date(0, 0, 0, 22)}
          selectable={esAdmin} onSelectSlot={(s) => nuevo(s.start)}
          onSelectEvent={(t) => esAdmin && setEditando({ ...t, hora: t.hora.slice(0, 5) })}
          formats={{ eventTimeRangeFormat: () => '', timeGutterFormat: 'HH:mm', agendaTimeRangeFormat: ({ start }) => moment(start).format('HH:mm') }}
          eventPropGetter={() => ({ style: { backgroundColor: '#0891b2', border: 'none', fontSize: '0.75rem' } })}
        />
      </div>
      {editando && <FormTurno turno={editando} opciones={opciones} onCerrar={() => setEditando(null)} onGuardado={() => { setEditando(null); cargar() }} />}
    </>
  )
}

function FormTurno({ turno, opciones, onCerrar, onGuardado }) {
  const [form, setForm] = useState({
    fecha: turno.fecha, hora: turno.hora,
    id_cliente: turno.id_cliente ?? '', id_peluquero: turno.id_peluquero ?? '', id_servicio: turno.id_servicio ?? '',
  })
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })

  async function guardar(e) {
    e.preventDefault()
    try {
      if (turno.id_turno) await api.put(`/panel/turnos/${turno.id_turno}`, form)
      else await api.post('/panel/turnos', form)
      toast.success('Turno guardado')
      onGuardado()
    } catch (err) { toast.error(mensajeError(err)) }
  }
  async function eliminar() {
    try { await api.delete(`/panel/turnos/${turno.id_turno}`); toast.success('Turno eliminado'); onGuardado() } catch (err) { toast.error(mensajeError(err)) }
  }

  const select = (k, lista, idK, texto) => (
    <select className="input" {...campo(k)}>
      <option value="">—</option>
      {lista.map((x) => <option key={x[idK]} value={x[idK]}>{texto(x)}</option>)}
    </select>
  )

  return (
    <Modal abierto titulo={turno.id_turno ? 'Modificar turno' : 'Nuevo turno'} onCerrar={onCerrar}>
      <form onSubmit={guardar} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Fecha *</label><input type="date" className="input" required {...campo('fecha')} /></div>
          <div><label className="label">Hora *</label><input type="time" className="input" required {...campo('hora')} /></div>
        </div>
        <div><label className="label">Cliente</label>{select('id_cliente', opciones.clientes, 'id_cliente', (c) => `${c.nombre} ${c.apellido || ''}`)}</div>
        <div><label className="label">Peluquero</label>{select('id_peluquero', opciones.peluqueros, 'id_peluquero', (p) => `${p.nombre} ${p.apellido || ''}`)}</div>
        <div><label className="label">Servicio</label>{select('id_servicio', opciones.servicios, 'id_servicio', (s) => `${s.nombre}${s.precio ? ` ($${s.precio})` : ''}`)}</div>
        <div className="flex justify-between pt-2">
          {turno.id_turno ? <button type="button" className="btn-peligro" onClick={eliminar}>Eliminar</button> : <span />}
          <div className="flex gap-2">
            <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
            <button className="btn-primario">Guardar</button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
