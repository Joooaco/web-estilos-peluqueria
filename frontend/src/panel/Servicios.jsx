import CrudSimple from './CrudSimple'

const pesos = (n) => (n == null ? '—' : `$ ${Number(n).toLocaleString('es-AR')}`)

export default function Servicios() {
  return (
    <CrudSimple
      titulo="Servicios" subtitulo="Lo que se cobra en los turnos (se usa para calcular las ganancias)"
      singular="Servicio" ruta="/panel/servicios" idCampo="id_servicio"
      textoVacio="Todavía no cargaste servicios"
      columnas={[
        { campo: 'nombre', titulo: 'Nombre' },
        { campo: 'descripcion', titulo: 'Descripción' },
        { campo: 'precio', titulo: 'Precio', render: (f) => pesos(f.precio) },
      ]}
      campos={[
        { campo: 'nombre', titulo: 'Nombre', requerido: true },
        { campo: 'descripcion', titulo: 'Descripción' },
        { campo: 'precio', titulo: 'Precio', tipo: 'number' },
      ]}
    />
  )
}
