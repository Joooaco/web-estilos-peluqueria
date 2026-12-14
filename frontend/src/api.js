import axios from 'axios'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

const api = axios.create({ baseURL: `${API_URL}/api` })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (error) => {
    // Sesión vencida: limpiar y volver al login
    if (error.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token')
      localStorage.removeItem('usuario')
      window.dispatchEvent(new Event('sesion-vencida'))
    }
    return Promise.reject(error)
  },
)

// Mensaje de error legible para mostrar en pantalla
export const mensajeError = (e) => e.response?.data?.error || 'Ocurrió un error, probá de nuevo'

// Las fotos vienen como /uploads/archivo.jpg desde el backend
export const urlFoto = (url) => (!url ? null : url.startsWith('http') ? url : `${API_URL}${url}`)

export default api
