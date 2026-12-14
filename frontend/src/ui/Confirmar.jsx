import Modal from './Modal'

export default function Confirmar({ abierto, mensaje, onConfirmar, onCerrar, textoBoton = 'Eliminar' }) {
  return (
    <Modal
      abierto={abierto}
      titulo="Confirmar"
      onCerrar={onCerrar}
      pie={<>
        <button className="btn-secundario" onClick={onCerrar}>Cancelar</button>
        <button className="btn-peligro" onClick={onConfirmar}>{textoBoton}</button>
      </>}
    >
      <p className="text-gray-700">{mensaje}</p>
    </Modal>
  )
}
