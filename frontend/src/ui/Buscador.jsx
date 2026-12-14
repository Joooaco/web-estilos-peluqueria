import { Search } from 'lucide-react'

export default function Buscador({ valor, onChange, placeholder = 'Buscar...' }) {
  return (
    <div className="relative w-full max-w-xs">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      <input className="input pl-9" value={valor} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  )
}
