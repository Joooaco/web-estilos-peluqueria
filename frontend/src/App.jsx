import { Routes, Route, Navigate } from 'react-router-dom'
import RutaPrivada from './auth/RutaPrivada'
import LoginPanel from './paginas/LoginPanel'
import RegistroLocal from './paginas/RegistroLocal'
import WebLayout from './web/WebLayout'
import InicioWeb from './web/Inicio'
import Resultados from './web/Resultados'
import Estilo from './web/Estilo'
import Local from './web/Local'
import MiPerfil from './web/MiPerfil'
import PanelLayout from './panel/PanelLayout'
import Inicio from './panel/Inicio'
import Trabajos from './panel/Trabajos'
import Peluqueros from './panel/Peluqueros'
import Resenas from './panel/Resenas'
import PerfilLocal from './panel/PerfilLocal'
import Turnos from './panel/Turnos'
import Clientes from './panel/Clientes'
import Servicios from './panel/Servicios'
import Ganancias from './panel/Ganancias'
import Usuarios from './panel/Usuarios'

export default function App() {
  return (
    <Routes>
      {/* Web del usuario */}
      <Route element={<WebLayout />}>
        <Route path="/" element={<InicioWeb />} />
        <Route path="/buscar" element={<Resultados />} />
        <Route path="/estilo/:id" element={<Estilo />} />
        <Route path="/local/:slug" element={<Local />} />
        <Route path="/perfil" element={<RutaPrivada tipo="cliente"><MiPerfil /></RutaPrivada>} />
      </Route>

      {/* Panel del local */}
      <Route path="/panel/login" element={<LoginPanel />} />
      <Route path="/panel/registro" element={<RegistroLocal />} />
      <Route path="/panel" element={<RutaPrivada tipo="local"><PanelLayout /></RutaPrivada>}>
        <Route index element={<Inicio />} />
        <Route path="trabajos" element={<Trabajos />} />
        <Route path="peluqueros" element={<Peluqueros />} />
        <Route path="resenas" element={<Resenas />} />
        <Route path="perfil" element={<PerfilLocal />} />
        <Route path="turnos" element={<Turnos />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="servicios" element={<Servicios />} />
        <Route path="ganancias" element={<Ganancias />} />
        <Route path="usuarios" element={<Usuarios />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
