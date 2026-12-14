require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(morgan('dev'));
app.use(express.json());

// Fotos subidas por los locales
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Rutas públicas y de usuarios
app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/publico'));
app.use('/api/resenas', require('./routes/resenas'));
app.use('/api/favoritos', require('./routes/favoritos'));

// Panel del local (requiere login de tipo "local")
app.use('/api/panel', require('./routes/panel'));

// Errores
app.use((err, req, res, next) => {
  // Errores de subida de fotos (tamaño, tipo de archivo) son culpa del pedido, no del servidor
  if (err.name === 'MulterError' || /Solo se aceptan/.test(err.message)) err.status = 400;
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Error del servidor' });
});

app.listen(PORT, () => console.log(`API de la web de estilos en http://localhost:${PORT}`));
