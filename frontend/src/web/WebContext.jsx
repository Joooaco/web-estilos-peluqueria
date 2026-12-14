import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { toast } from 'sonner'
import api, { mensajeError } from '../api'
import { useAuth } from '../auth/AuthContext'

// Estado compartido de la web del usuario: ventana de login y favoritos guardados
const WebContext = createContext(null)

export function WebProvider({ children }) {
  const { usuario } = useAuth()
  const [modalAuth, setModalAuth] = useState(null) // null | 'login' | 'registro'
  const [favoritos, setFavoritos] = useState(new Set())

  useEffect(() => {
    if (usuario?.tipo === 'cliente') api.get('/favoritos/ids').then((r) => setFavoritos(new Set(r.data))).catch(() => {})
    else setFavoritos(new Set())
  }, [usuario])

  // Devuelve true si el usuario puede seguir; si no, abre el login
  const requiereCliente = useCallback(() => {
    if (!usuario) { setModalAuth('login'); return false }
    if (usuario.tipo !== 'cliente') { toast.info('Para esto necesitás una cuenta de usuario, no la de un local'); return false }
    return true
  }, [usuario])

  const alternarFavorito = useCallback(async (idTrabajo) => {
    if (!requiereCliente()) return
    const guardado = favoritos.has(idTrabajo)
    const nuevo = new Set(favoritos)
    guardado ? nuevo.delete(idTrabajo) : nuevo.add(idTrabajo)
    setFavoritos(nuevo)
    try {
      if (guardado) await api.delete(`/favoritos/${idTrabajo}`)
      else { await api.post(`/favoritos/${idTrabajo}`); toast.success('Guardado en tus favoritos') }
    } catch (e) {
      setFavoritos(favoritos)
      toast.error(mensajeError(e))
    }
  }, [favoritos, requiereCliente])

  return (
    <WebContext.Provider value={{ modalAuth, setModalAuth, requiereCliente, favoritos, alternarFavorito }}>
      {children}
    </WebContext.Provider>
  )
}

export const useWeb = () => useContext(WebContext)
