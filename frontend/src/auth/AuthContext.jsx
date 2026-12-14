import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => JSON.parse(localStorage.getItem('usuario') || 'null'))

  useEffect(() => {
    const alVencer = () => setUsuario(null)
    window.addEventListener('sesion-vencida', alVencer)
    return () => window.removeEventListener('sesion-vencida', alVencer)
  }, [])

  function guardarSesion({ token, usuario }) {
    localStorage.setItem('token', token)
    localStorage.setItem('usuario', JSON.stringify(usuario))
    setUsuario(usuario)
    return usuario
  }

  const login = async (correo, pass) => guardarSesion((await api.post('/auth/login', { correo, pass })).data)
  const registrar = async (datos) => guardarSesion((await api.post('/auth/registro', datos)).data)
  const registrarLocal = async (datos) => guardarSesion((await api.post('/auth/registro-local', datos)).data)

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
    setUsuario(null)
  }

  const esAdmin = usuario?.tipo === 'local' && usuario?.rol === 'admin'

  return (
    <AuthContext.Provider value={{ usuario, esAdmin, login, registrar, registrarLocal, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
