import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useNavigate, useSearchParams } from 'react-router-dom'
import { Scissors, LogOut, User, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { WebProvider, useWeb } from './WebContext'
import BarraBusqueda from './BarraBusqueda'
import ModalAuth from './ModalAuth'

export default function WebLayout() {
  return (
    <WebProvider>
      <div className="min-h-screen bg-white">
        <Encabezado />
        <main className="mx-auto max-w-[1600px] px-3 pb-16 sm:px-6"><Outlet /></main>
        <ModalAuth />
      </div>
    </WebProvider>
  )
}

function Encabezado() {
  const { usuario } = useAuth()
  const { setModalAuth } = useWeb()
  const [params, setParams] = useSearchParams()

  // /?login=1 abre la ventana de inicio de sesión (lo usan las páginas que piden cuenta)
  useEffect(() => {
    if (params.get('login')) { setModalAuth('login'); params.delete('login'); setParams(params, { replace: true }) }
  }, [params])

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-3 py-3 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-1.5 font-bold text-rose-600">
          <Scissors size={22} /> <span className="hidden text-lg sm:inline">Estilos</span>
        </Link>
        <div className="flex-1"><BarraBusqueda /></div>
        {usuario ? <MenuUsuario /> : (
          <div className="flex shrink-0 gap-2">
            <button onClick={() => setModalAuth('login')} className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700">Iniciar sesión</button>
            <button onClick={() => setModalAuth('registro')} className="hidden rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold hover:bg-gray-200 md:block">Registrarse</button>
          </div>
        )}
      </div>
    </header>
  )
}

function MenuUsuario() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const cerrar = (e) => ref.current && !ref.current.contains(e.target) && setAbierto(false)
    document.addEventListener('mousedown', cerrar)
    return () => document.removeEventListener('mousedown', cerrar)
  }, [])

  const esLocal = usuario.tipo === 'local'
  const ir = (ruta) => { setAbierto(false); navigate(ruta) }

  return (
    <div className="relative shrink-0" ref={ref}>
      <button onClick={() => setAbierto(!abierto)} className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 font-semibold text-gray-700 hover:bg-gray-300" aria-label="Mi cuenta">
        {usuario.nombre?.[0]?.toUpperCase()}
      </button>
      {abierto && (
        <div className="absolute right-0 top-12 w-56 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-black/5">
          <div className="px-3 py-2">
            <p className="font-semibold">{usuario.nombre}</p>
            <p className="text-xs text-gray-500">{esLocal ? 'Cuenta de local' : 'Personal'}</p>
          </div>
          {esLocal
            ? <button onClick={() => ir('/panel')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-gray-100"><LayoutDashboard size={16} /> Ir al panel</button>
            : <button onClick={() => ir('/perfil')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-gray-100"><User size={16} /> Mi perfil</button>}
          <button onClick={() => { logout(); ir('/') }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-gray-100"><LogOut size={16} /> Cerrar sesión</button>
        </div>
      )}
    </div>
  )
}
