import CrudSimple from './CrudSimple'

export default function Clientes() {
  return (
    <CrudSimple
      titulo="Clientes" singular="Cliente" ruta="/panel/clientes" idCampo="id_cliente"
      textoVacio="Todavía no cargaste clientes"
      columnas={[
        { campo: 'nombre', titulo: 'Nombre' },
        { campo: 'apellido', titulo: 'Apellido' },
        { campo: 'telefono', titulo: 'Teléfono' },
        { campo: 'correo', titulo: 'Correo' },
      ]}
      campos={[
        { campo: 'nombre', titulo: 'Nombre', requerido: true },
        { campo: 'apellido', titulo: 'Apellido' },
        { campo: 'telefono', titulo: 'Teléfono', tipo: 'tel' },
        { campo: 'correo', titulo: 'Correo', tipo: 'email' },
      ]}
    />
  )
}
