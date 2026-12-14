import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Copy, MapPin, Store } from 'lucide-react'
import { toast } from 'sonner'
import api, { mensajeError, urlFoto } from '../api'
import { useAuth } from '../auth/AuthContext'
import Encabezado from '../ui/Encabezado'

const CAMPOS = ['nombre', 'descripcion', 'direccion', 'zona', 'latitud', 'longitud', 'telefono', 'instagram']

export default function PerfilLocal() {
  const { esAdmin } = useAuth()
  const { local, recargarLocal } = useOutletContext()
  const [form, setForm] = useState(null)
  const [foto, setFoto] = useState(null)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => { if (local) setForm(Object.fromEntries(CAMPOS.map((c) => [c, local[c] ?? '']))) }, [local])
  if (!form) return <p className="text-gray-400">Cargando...</p>

  const linkPublico = `${window.location.origin}/local/${local.slug}`
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }), disabled: !esAdmin })

  function copiarLink() {
    navigator.clipboard.writeText(linkPublico).then(() => toast.success('Link copiado. Pegalo en la bio de Instagram'))
  }

  function usarMiUbicacion() {
    if (!navigator.geolocation) return toast.error('Tu navegador no permite obtener la ubicación')
    navigator.geolocation.getCurrentPosition(
      (p) => { setForm({ ...form, latitud: p.coords.latitude.toFixed(7), longitud: p.coords.longitude.toFixed(7) }); toast.success('Ubicación cargada') },
      () => toast.error('No se pudo obtener la ubicación'),
    )
  }

  async function guardar(e) {
    e.preventDefault()
    const datos = new FormData()
    Object.entries(form).forEach(([k, v]) => datos.append(k, v ?? ''))
    if (foto) datos.append('foto_perfil', foto)
    setGuardando(true)
    try {
      await api.put('/panel/local', datos)
      toast.success('Perfil actualizado')
      setFoto(null)
      recargarLocal()
    } catch (err) { toast.error(mensajeError(err)) } finally { setGuardando(false) }
  }

  const fotoActual = foto ? URL.createObjectURL(foto) : urlFoto(local.foto_perfil)

  return (
    <>
      <Encabezado titulo="Perfil público" subtitulo="Así te ven los usuarios en la web" />

      <div className="tarjeta mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-sm font-medium">Link para tu bio de Instagram u otras redes</p>
          <p className="break-all text-sm text-cyan-700">{linkPublico}</p>
        </div>
        <button className="btn-primario" onClick={copiarLink}><Copy size={16} /> Copiar link</button>
      </div>

      <form onSubmit={guardar} className="tarjeta space-y-4 p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-gray-200">
            {fotoActual ? <img src={fotoActual} className="h-full w-full object-cover" alt="" /> : <Store className="text-gray-400" />}
          </div>
          {esAdmin && (
            <label className="btn-secundario cursor-pointer">
              Cambiar foto
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => setFoto(e.target.files[0])} />
            </label>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Nombre del local *</label><input className="input" required {...campo('nombre')} /></div>
          <div><label className="label">Instagram</label><input className="input" placeholder="@milocal" {...campo('instagram')} /></div>
          <div><label className="label">Dirección</label><input className="input" {...campo('direccion')} /></div>
          <div><label className="label">Zona / barrio</label><input className="input" placeholder="Ej: Palermo, CABA" {...campo('zona')} /></div>
          <div><label className="label">Teléfono</label><input className="input" {...campo('telefono')} /></div>
        </div>
        <div><label className="label">Descripción</label><textarea className="input" rows={3} {...campo('descripcion')} /></div>

        <div className="rounded-md bg-gray-50 p-4">
          <p className="label">Ubicación en el mapa <span className="font-normal text-gray-400">(sin esto no aparecés en "buscar por zona")</span></p>
          <div className="flex flex-wrap items-end gap-2">
            <input className="input max-w-[10rem]" placeholder="Latitud" {...campo('latitud')} />
            <input className="input max-w-[10rem]" placeholder="Longitud" {...campo('longitud')} />
            {esAdmin && <button type="button" className="btn-secundario" onClick={usarMiUbicacion}><MapPin size={16} /> Estoy en el local</button>}
          </div>
        </div>
        {esAdmin && <div className="flex justify-end"><button className="btn-primario" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar cambios'}</button></div>}
      </form>
    </>
  )
}
