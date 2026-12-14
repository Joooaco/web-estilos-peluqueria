import { Star } from 'lucide-react'

// Muestra un puntaje (ej: 4.3) o, con onChange, deja elegir de 1 a 5
export default function Estrellas({ valor = 0, onChange, tamano = 16, mostrarNumero = false }) {
  const v = Number(valor) || 0
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const llena = v >= n - 0.25
        const Icono = (
          <Star size={tamano} className={llena ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
        )
        return onChange
          ? <button key={n} type="button" onClick={() => onChange(n)} aria-label={`${n} estrellas`}>{Icono}</button>
          : <span key={n}>{Icono}</span>
      })}
      {mostrarNumero && <span className="ml-1 text-sm text-gray-600">{v ? v.toFixed(1) : 'Sin reseñas'}</span>}
    </span>
  )
}
