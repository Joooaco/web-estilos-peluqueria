import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import api, { mensajeError } from '../api'

// Trae resultados de /api/buscar con "Cargar más"
export default function useBusqueda(filtros) {
  const [items, setItems] = useState([])
  const [pagina, setPagina] = useState(1)
  const [hayMas, setHayMas] = useState(false)
  const [cargando, setCargando] = useState(true)
  const clave = JSON.stringify(filtros)

  const cargar = useCallback(async (p) => {
    setCargando(true)
    try {
      const { data } = await api.get('/buscar', { params: { ...filtros, pagina: p } })
      setItems((prev) => (p === 1 ? data.resultados : [...prev, ...data.resultados]))
      setHayMas(data.hayMas)
      setPagina(p)
    } catch (e) { toast.error(mensajeError(e)) } finally { setCargando(false) }
  }, [clave])

  useEffect(() => { setItems([]); cargar(1) }, [cargar])

  return { items, cargando, hayMas, cargarMas: () => cargar(pagina + 1) }
}
