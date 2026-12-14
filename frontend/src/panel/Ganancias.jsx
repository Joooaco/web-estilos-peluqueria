import { useEffect, useState } from 'react'
import { Bar } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js'
import { toast } from 'sonner'
import api, { mensajeError } from '../api'
import Encabezado from '../ui/Encabezado'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

const PERIODOS = [['dia', 'Diarias'], ['semana', 'Semanales'], ['mes', 'Mensuales'], ['anio', 'Anuales']]
const pesos = (n) => `$ ${Number(n || 0).toLocaleString('es-AR')}`

export default function Ganancias() {
  const [periodo, setPeriodo] = useState('mes')
  const [filas, setFilas] = useState([])

  useEffect(() => {
    api.get('/panel/ganancias', { params: { periodo } }).then((r) => setFilas(r.data)).catch((e) => toast.error(mensajeError(e)))
  }, [periodo])

  const total = filas.reduce((s, f) => s + Number(f.total), 0)
  const turnos = filas.reduce((s, f) => s + f.turnos, 0)

  return (
    <>
      <Encabezado titulo="Ganancias" subtitulo="Calculadas con el precio del servicio de cada turno">
        <div className="flex rounded-md border border-gray-300 bg-white p-0.5">
          {PERIODOS.map(([v, t]) => (
            <button key={v} onClick={() => setPeriodo(v)} className={`rounded px-3 py-1 text-sm ${periodo === v ? 'bg-cyan-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>{t}</button>
          ))}
        </div>
      </Encabezado>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        <div className="tarjeta p-4"><p className="text-xs text-gray-500">Total</p><p className="text-2xl font-bold">{pesos(total)}</p></div>
        <div className="tarjeta p-4"><p className="text-xs text-gray-500">Turnos</p><p className="text-2xl font-bold">{turnos}</p></div>
        <div className="tarjeta p-4"><p className="text-xs text-gray-500">Promedio por turno</p><p className="text-2xl font-bold">{pesos(turnos ? total / turnos : 0)}</p></div>
      </div>

      <div className="tarjeta mb-6 p-4">
        {filas.length ? (
          <Bar
            data={{ labels: filas.map((f) => f.periodo), datasets: [{ data: filas.map((f) => f.total), backgroundColor: '#0891b2', borderRadius: 4 }] }}
            options={{ responsive: true, plugins: { tooltip: { callbacks: { label: (c) => pesos(c.raw) } } }, scales: { y: { ticks: { callback: (v) => pesos(v) } } } }}
          />
        ) : <p className="py-10 text-center text-gray-400">Todavía no hay turnos con servicios cargados</p>}
      </div>

      {!!filas.length && (
        <div className="tarjeta overflow-x-auto">
          <table className="tabla">
            <thead><tr><th>Período</th><th>Turnos</th><th className="text-right">Total</th></tr></thead>
            <tbody>
              {[...filas].reverse().map((f) => (
                <tr key={f.periodo}><td>{f.periodo}</td><td>{f.turnos}</td><td className="text-right">{pesos(f.total)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
