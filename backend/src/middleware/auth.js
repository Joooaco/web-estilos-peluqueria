const jwt = require('jsonwebtoken');

// Lee el token "Authorization: Bearer <token>" y deja los datos en req.usuario
function requiereLogin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Necesitás iniciar sesión' });
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Sesión vencida o inválida' });
  }
}

function soloCliente(req, res, next) {
  if (req.usuario.tipo !== 'cliente') return res.status(403).json({ error: 'Solo para usuarios de la web' });
  next();
}

function soloLocal(req, res, next) {
  if (req.usuario.tipo !== 'local' || !req.usuario.id_local) {
    return res.status(403).json({ error: 'Solo para cuentas de locales' });
  }
  next();
}

// Para modificar datos en el panel hace falta rol admin (lectura solo puede ver)
function soloAdminLocal(req, res, next) {
  if (req.method !== 'GET' && req.usuario.rol !== 'admin') {
    return res.status(403).json({ error: 'Tu usuario es de solo lectura' });
  }
  next();
}

module.exports = { requiereLogin, soloCliente, soloLocal, soloAdminLocal };
