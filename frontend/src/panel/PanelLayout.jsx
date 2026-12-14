import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom'
import {
  LayoutDashboard, Images, Scissors, Star, Store, Users, Calendar, Tag, BarChart3, UserCog, LogOut, Menu, ExternalLink,
} from 'lucide-react'
import api from '../api'
import { useAuth } from '../auth/AuthContext'

const SECCIONES = [
  { grupo: 'Vitrina', items: [
    { to: '/panel', icono: LayoutDashboard, texto: 'Inicio', end: true },
    { to: '/panel/trabajos', icono: Images, texto: 'Trabajos' },
    { to: '/panel/peluqueros', icono: Scissors, texto: 'Peluqueros' },
    { to: '/panel/resenas', icono: Star, texto: 'Reseñas' },
    { to: '/panel/perfil', icono: Store, texto: 'Perfil público' },
  ] },
  { grupo: 'Gestión', items: [
    { to: '/panel/turnos', icono: Calendar, texto: 'Turnos' },
    { to: '/panel/clientes', icono: Users, texto: 'Clientes' },
    { to: '/panel/servicios', icono: Tag, texto: 'Servicios' },
    { to: '/panel/ganancias', icono: BarChart3, texto: 'Ganancias' },
    { to: '/panel/usuarios', icono: UserCog, texto: 'Usuarios' },
  ] },
]

export default function PanelLayout() {
  const { usuario, logout, esAdmin } = useAuth()
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const [local, setLocal] = useState(null)

  useEffect(() => { api.get('/panel/local').then((r) => setLocal(r.data)).catch(() => {}) }, [])

  const salir = () => { logout(); navigate('/panel/login') }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Barra lateral oscura (como en sistema-peluqueria) */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-60 transform bg-gray-900 text-gray-300 transition-transform lg:translate-x-0 ${abierto ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-14 items-center gap-2 border-b border-gray-800 px-4 text-white">
          <Scissors size={20} className="text-cyan-400" />
          <span className="truncate font-semibold">{local?.nombre || 'Mi local'}</span>
        </div>
        <nav className="space-y-6 p-3">
          {SECCIONES.map((s) => (
            <div key={s.grupo}>
              <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">{s.grupo}</p>
              {s.items.map(({ to, icono: Icono, texto, end }) => (
                <NavLink
                  key={to} to={to} end={end} onClick={() => setAbierto(false)}
                  className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-cyan-600 text-white' : 'hover:bg-gray-800 hover:text-white'}`}
                >
                  <Icono size={18} /> {texto}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      {abierto && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setAbierto(false)} />}

      <div className="lg:pl-60">
        {/* Barra superior celeste */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-cyan-500 px-4 text-white shadow">
          <button className="lg:hidden" onClick={() => setAbierto(true)} aria-label="Abrir menú"><Menu /></button>
          <span className="hidden font-medium lg:block">Panel del local</span>
          <div className="flex items-center gap-3 text-sm">
            {local?.slug && (
              <Link to={`/local/${local.slug}`} target="_blank" className="hidden items-center gap-1 hover:underline sm:flex">
                Ver mi perfil <ExternalLink size={14} />
              </Link>
            )}
            <span className="hidden sm:inline">{usuario?.nombre}{!esAdmin && ' (solo lectura)'}</span>
            <button onClick={salir} className="flex items-center gap-1 rounded-md border border-white/60 px-2 py-1 hover:bg-white/10">
              <LogOut size={14} /> Salir
            </button>
          </div>
        </header>
        <main className="p-4 sm:p-6">
          <Outlet context={{ local, recargarLocal: () => api.get('/panel/local').then((r) => setLocal(r.data)) }} />
        </main>
      </div>
    </div>
  )
}
