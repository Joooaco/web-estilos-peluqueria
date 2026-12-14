import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

// tipo: 'local' para el panel, 'cliente' para el perfil del usuario
export default function RutaPrivada({ tipo, children }) {
  const { usuario } = useAuth()
  const location = useLocation()
  const loginUrl = tipo === 'local' ? '/panel/login' : '/?login=1' // en la web el login es una ventana
  if (!usuario) return <Navigate to={loginUrl} state={{ desde: location.pathname }} replace />
  if (tipo && usuario.tipo !== tipo) return <Navigate to={usuario.tipo === 'local' ? '/panel' : '/'} replace />
  return children
}
