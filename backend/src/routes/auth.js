const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { requiereLogin } = require('../middleware/auth');

function crearToken(u) {
  return jwt.sign(
    { id_usuario: u.id_usuario, nombre: u.nombre, tipo: u.tipo, id_local: u.id_local, rol: u.rol },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function slugify(texto) {
  return texto.toString().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function validarCuenta({ nombre, correo, pass }) {
  if (!nombre || !correo || !pass) return 'Faltan nombre, correo o contraseña';
  if (pass.length < 6) return 'La contraseña debe tener al menos 6 caracteres';
  return null;
}

// Registro de un usuario de la web (para dejar reseñas)
router.post('/registro', async (req, res, next) => {
  try {
    const { nombre, apellido, correo, pass } = req.body;
    const error = validarCuenta(req.body);
    if (error) return res.status(400).json({ error });
    const hash = await bcrypt.hash(pass, 10);
    const [r] = await db.query(
      "INSERT INTO usuarios (nombre, apellido, correo, pass, tipo) VALUES (?, ?, ?, ?, 'cliente')",
      [nombre, apellido || null, correo.toLowerCase(), hash]
    );
    const usuario = { id_usuario: r.insertId, nombre, tipo: 'cliente', id_local: null, rol: null };
    res.status(201).json({ token: crearToken(usuario), usuario });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ese correo ya está registrado' });
    next(e);
  }
});

// Registro de un local nuevo + su usuario administrador
router.post('/registro-local', async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    const { nombre, apellido, correo, pass, local = {} } = req.body;
    const error = validarCuenta(req.body) || (!local.nombre && 'Falta el nombre del local');
    if (error) return res.status(400).json({ error });

    await conn.beginTransaction();
    let slug = slugify(local.nombre);
    const [existe] = await conn.query('SELECT 1 FROM locales WHERE slug = ?', [slug]);
    if (existe.length) slug = `${slug}-${Date.now().toString(36)}`;

    const [rl] = await conn.query(
      `INSERT INTO locales (nombre, slug, descripcion, direccion, zona, latitud, longitud, telefono, instagram)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [local.nombre, slug, local.descripcion || null, local.direccion || null, local.zona || null,
       local.latitud || null, local.longitud || null, local.telefono || null, local.instagram || null]
    );
    const hash = await bcrypt.hash(pass, 10);
    const [ru] = await conn.query(
      "INSERT INTO usuarios (nombre, apellido, correo, pass, tipo, id_local, rol) VALUES (?, ?, ?, ?, 'local', ?, 'admin')",
      [nombre, apellido || null, correo.toLowerCase(), hash, rl.insertId]
    );
    await conn.commit();

    const usuario = { id_usuario: ru.insertId, nombre, tipo: 'local', id_local: rl.insertId, rol: 'admin' };
    res.status(201).json({ token: crearToken(usuario), usuario, local: { id_local: rl.insertId, slug } });
  } catch (e) {
    await conn.rollback();
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ese correo ya está registrado' });
    next(e);
  } finally {
    conn.release();
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { correo, pass } = req.body;
    if (!correo || !pass) return res.status(400).json({ error: 'Ingresá correo y contraseña' });
    const [rows] = await db.query("SELECT * FROM usuarios WHERE correo = ? AND estado = 'A'", [correo.toLowerCase()]);
    const u = rows[0];
    if (!u || !(await bcrypt.compare(pass, u.pass))) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }
    const usuario = { id_usuario: u.id_usuario, nombre: u.nombre, tipo: u.tipo, id_local: u.id_local, rol: u.rol };
    res.json({ token: crearToken(usuario), usuario });
  } catch (e) { next(e); }
});

// Datos del usuario logueado
router.get('/yo', requiereLogin, async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT id_usuario, nombre, apellido, correo, tipo, id_local, rol, foto_perfil, creado_en FROM usuarios WHERE id_usuario = ?',
      [req.usuario.id_usuario]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

module.exports = router;
module.exports.slugify = slugify;
