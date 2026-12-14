// Panel del local (la parte "sistema-peluqueria"). Todo queda filtrado por el local del usuario.
const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const db = require('../db');
const upload = require('../middleware/upload');
const { requiereLogin, soloLocal, soloAdminLocal } = require('../middleware/auth');

router.use(requiereLogin, soloLocal, soloAdminLocal);

const UPLOADS = path.join(__dirname, '..', '..', 'uploads');
const urlDe = (file) => `/uploads/${file.filename}`;
function borrarArchivo(url) {
  if (url && url.startsWith('/uploads/')) fs.unlink(path.join(UPLOADS, path.basename(url)), () => {});
}

/* ---------------- CRUD genérico para tablas simples ---------------- */
function crud(tabla, id, campos, orden, porDefecto = {}) {
  const r = require('express').Router();
  const limpiar = (body) => campos.map((c) => (body[c] === '' || body[c] === undefined ? (porDefecto[c] ?? null) : body[c]));

  r.get('/', async (req, res, next) => {
    try {
      const [rows] = await db.query(`SELECT * FROM ${tabla} WHERE id_local = ? ORDER BY ${orden}`, [req.usuario.id_local]);
      res.json(rows);
    } catch (e) { next(e); }
  });
  r.post('/', async (req, res, next) => {
    try {
      const [x] = await db.query(
        `INSERT INTO ${tabla} (id_local, ${campos.join(', ')}) VALUES (?, ${campos.map(() => '?').join(', ')})`,
        [req.usuario.id_local, ...limpiar(req.body)]
      );
      res.status(201).json({ [id]: x.insertId });
    } catch (e) { next(e); }
  });
  r.put('/:id', async (req, res, next) => {
    try {
      const [x] = await db.query(
        `UPDATE ${tabla} SET ${campos.map((c) => `${c} = ?`).join(', ')} WHERE ${id} = ? AND id_local = ?`,
        [...limpiar(req.body), req.params.id, req.usuario.id_local]
      );
      if (!x.affectedRows) return res.status(404).json({ error: 'No encontrado' });
      res.json({ ok: true });
    } catch (e) { next(e); }
  });
  r.delete('/:id', async (req, res, next) => {
    try {
      const [x] = await db.query(`DELETE FROM ${tabla} WHERE ${id} = ? AND id_local = ?`, [req.params.id, req.usuario.id_local]);
      if (!x.affectedRows) return res.status(404).json({ error: 'No encontrado' });
      res.json({ ok: true });
    } catch (e) { next(e); }
  });
  return r;
}

router.use('/peluqueros', crud('peluqueros', 'id_peluquero', ['nombre', 'apellido', 'correo', 'telefono', 'activo'], 'nombre', { activo: 1 }));
router.use('/servicios', crud('servicios', 'id_servicio', ['nombre', 'descripcion', 'precio'], 'nombre'));
router.use('/clientes', crud('clientes', 'id_cliente', ['nombre', 'apellido', 'correo', 'telefono'], 'nombre'));

/* ---------------- Perfil del local ---------------- */
router.get('/local', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT l.*, vl.puntaje, vl.cantidad_resenas FROM locales l
       LEFT JOIN v_puntaje_local vl ON vl.id_local = l.id_local WHERE l.id_local = ?`, [req.usuario.id_local]
    );
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.put('/local', upload.single('foto_perfil'), async (req, res, next) => {
  try {
    const campos = ['nombre', 'descripcion', 'direccion', 'zona', 'latitud', 'longitud', 'telefono', 'instagram'];
    if (!req.body.nombre) {
      if (req.file) borrarArchivo(urlDe(req.file));
      return res.status(400).json({ error: 'El nombre del local es obligatorio' });
    }
    const valores = campos.map((c) => (req.body[c] === '' || req.body[c] === undefined ? null : req.body[c]));
    let sqlFoto = '';
    if (req.file) {
      const [ant] = await db.query('SELECT foto_perfil FROM locales WHERE id_local = ?', [req.usuario.id_local]);
      borrarArchivo(ant[0]?.foto_perfil);
      sqlFoto = ', foto_perfil = ?';
      valores.push(urlDe(req.file));
    }
    await db.query(
      `UPDATE locales SET ${campos.map((c) => `${c} = ?`).join(', ')}${sqlFoto} WHERE id_local = ?`,
      [...valores, req.usuario.id_local]
    );
    res.json({ ok: true });
  } catch (e) { next(e); }
});

/* ---------------- Trabajos (carrete de fotos) ---------------- */
router.get('/trabajos', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT t.*, p.nombre AS peluquero_nombre,
              (SELECT f.url FROM fotos_trabajo f WHERE f.id_trabajo = t.id_trabajo ORDER BY f.orden, f.id_foto LIMIT 1) AS portada,
              (SELECT COUNT(*) FROM fotos_trabajo f WHERE f.id_trabajo = t.id_trabajo) AS cantidad_fotos
       FROM trabajos t LEFT JOIN peluqueros p ON p.id_peluquero = t.id_peluquero
       WHERE t.id_local = ? ORDER BY t.creado_en DESC`, [req.usuario.id_local]
    );
    res.json(rows);
  } catch (e) { next(e); }
});

router.get('/trabajos/:id', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM trabajos WHERE id_trabajo = ? AND id_local = ?', [req.params.id, req.usuario.id_local]);
    if (!rows.length) return res.status(404).json({ error: 'Trabajo no encontrado' });
    const [fotos] = await db.query('SELECT * FROM fotos_trabajo WHERE id_trabajo = ? ORDER BY orden, id_foto', [req.params.id]);
    res.json({ ...rows[0], fotos });
  } catch (e) { next(e); }
});

// Si el pedido se rechaza, borra las fotos que multer ya guardó
function rechazar(req, res, mensaje) {
  (req.files || []).forEach((f) => borrarArchivo(urlDe(f)));
  return res.status(400).json({ error: mensaje });
}

async function peluqueroDelLocal(idPeluquero, idLocal) {
  if (!idPeluquero) return true;
  const [r] = await db.query('SELECT 1 FROM peluqueros WHERE id_peluquero = ? AND id_local = ?', [idPeluquero, idLocal]);
  return r.length > 0;
}

// Crear trabajo: multipart/form-data con campos + hasta 10 archivos en "fotos"
router.post('/trabajos', upload.array('fotos', 10), async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    const { nombre, estilo_generico, descripcion, id_peluquero, precio_min, precio_max } = req.body;
    if (!nombre || !estilo_generico) return rechazar(req, res, 'Faltan el nombre y el estilo genérico');
    if (!req.files?.length) return rechazar(req, res, 'Subí al menos una foto');
    if (!(await peluqueroDelLocal(id_peluquero, req.usuario.id_local))) return rechazar(req, res, 'Peluquero inválido');

    await conn.beginTransaction();
    const [t] = await conn.query(
      `INSERT INTO trabajos (id_local, id_peluquero, nombre, estilo_generico, descripcion, precio_min, precio_max)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.usuario.id_local, id_peluquero || null, nombre, estilo_generico.trim().toLowerCase(),
       descripcion || null, precio_min || null, precio_max || null]
    );
    for (const [i, f] of req.files.entries()) {
      await conn.query('INSERT INTO fotos_trabajo (id_trabajo, url, orden) VALUES (?, ?, ?)', [t.insertId, urlDe(f), i]);
    }
    await conn.commit();
    res.status(201).json({ id_trabajo: t.insertId });
  } catch (e) {
    await conn.rollback();
    (req.files || []).forEach((f) => borrarArchivo(urlDe(f)));
    next(e);
  } finally {
    conn.release();
  }
});

// Editar trabajo (y opcionalmente agregar más fotos)
router.put('/trabajos/:id', upload.array('fotos', 10), async (req, res, next) => {
  try {
    const { nombre, estilo_generico, descripcion, id_peluquero, precio_min, precio_max } = req.body;
    if (!nombre || !estilo_generico) return rechazar(req, res, 'Faltan el nombre y el estilo genérico');
    if (!(await peluqueroDelLocal(id_peluquero, req.usuario.id_local))) return rechazar(req, res, 'Peluquero inválido');
    const [x] = await db.query(
      `UPDATE trabajos SET nombre = ?, estilo_generico = ?, descripcion = ?, id_peluquero = ?, precio_min = ?, precio_max = ?
       WHERE id_trabajo = ? AND id_local = ?`,
      [nombre, (estilo_generico || '').trim().toLowerCase(), descripcion || null, id_peluquero || null,
       precio_min || null, precio_max || null, req.params.id, req.usuario.id_local]
    );
    if (!x.affectedRows) {
      (req.files || []).forEach((f) => borrarArchivo(urlDe(f)));
      return res.status(404).json({ error: 'Trabajo no encontrado' });
    }
    if (req.files?.length) {
      const [[{ max }]] = await db.query('SELECT COALESCE(MAX(orden), -1) AS max FROM fotos_trabajo WHERE id_trabajo = ?', [req.params.id]);
      for (const [i, f] of req.files.entries()) {
        await db.query('INSERT INTO fotos_trabajo (id_trabajo, url, orden) VALUES (?, ?, ?)', [req.params.id, urlDe(f), max + 1 + i]);
      }
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/trabajos/:id', async (req, res, next) => {
  try {
    const [fotos] = await db.query(
      `SELECT f.url FROM fotos_trabajo f JOIN trabajos t ON t.id_trabajo = f.id_trabajo
       WHERE t.id_trabajo = ? AND t.id_local = ?`, [req.params.id, req.usuario.id_local]
    );
    const [x] = await db.query('DELETE FROM trabajos WHERE id_trabajo = ? AND id_local = ?', [req.params.id, req.usuario.id_local]);
    if (!x.affectedRows) return res.status(404).json({ error: 'Trabajo no encontrado' });
    fotos.forEach((f) => borrarArchivo(f.url));
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/trabajos/:id/fotos/:idFoto', async (req, res, next) => {
  try {
    const [fotos] = await db.query(
      `SELECT f.id_foto, f.url FROM fotos_trabajo f JOIN trabajos t ON t.id_trabajo = f.id_trabajo
       WHERE f.id_foto = ? AND t.id_trabajo = ? AND t.id_local = ?`,
      [req.params.idFoto, req.params.id, req.usuario.id_local]
    );
    if (!fotos.length) return res.status(404).json({ error: 'Foto no encontrada' });
    await db.query('DELETE FROM fotos_trabajo WHERE id_foto = ?', [req.params.idFoto]);
    borrarArchivo(fotos[0].url);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

/* ---------------- Reseñas recibidas ---------------- */
router.get('/resenas', async (req, res, next) => {
  try {
    const [resenas] = await db.query(
      `SELECT r.*, u.nombre AS usuario_nombre, p.nombre AS peluquero_nombre, t.nombre AS trabajo_nombre
       FROM resenas r
       JOIN usuarios u ON u.id_usuario = r.id_usuario
       JOIN peluqueros p ON p.id_peluquero = r.id_peluquero
       LEFT JOIN trabajos t ON t.id_trabajo = r.id_trabajo
       WHERE r.id_local = ? ORDER BY r.creado_en DESC`, [req.usuario.id_local]
    );
    const [porPeluquero] = await db.query(
      `SELECT vp.*, p.nombre, p.apellido FROM v_puntaje_peluquero vp
       JOIN peluqueros p ON p.id_peluquero = vp.id_peluquero WHERE vp.id_local = ?`, [req.usuario.id_local]
    );
    const [[local]] = await db.query('SELECT puntaje, cantidad_resenas FROM v_puntaje_local WHERE id_local = ?', [req.usuario.id_local]);
    res.json({ local, porPeluquero, resenas });
  } catch (e) { next(e); }
});

/* ---------------- Turnos ---------------- */
router.get('/turnos', async (req, res, next) => {
  try {
    const params = [req.usuario.id_local];
    let filtro = '';
    if (req.query.desde && req.query.hasta) {
      filtro = 'AND t.fecha BETWEEN ? AND ?';
      params.push(req.query.desde, req.query.hasta);
    }
    const [rows] = await db.query(
      `SELECT t.*, c.nombre AS cliente_nombre, c.apellido AS cliente_apellido,
              p.nombre AS peluquero_nombre, s.nombre AS servicio_nombre, s.precio
       FROM turnos t
       LEFT JOIN clientes c ON c.id_cliente = t.id_cliente
       LEFT JOIN peluqueros p ON p.id_peluquero = t.id_peluquero
       LEFT JOIN servicios s ON s.id_servicio = t.id_servicio
       WHERE t.id_local = ? ${filtro} ORDER BY t.fecha, t.hora`, params
    );
    res.json(rows);
  } catch (e) { next(e); }
});

// Verifica que cliente, peluquero y servicio sean de este local
async function validarTurno(body, idLocal) {
  const checks = [['clientes', 'id_cliente'], ['peluqueros', 'id_peluquero'], ['servicios', 'id_servicio']];
  for (const [tabla, campo] of checks) {
    if (body[campo]) {
      const [r] = await db.query(`SELECT 1 FROM ${tabla} WHERE ${campo} = ? AND id_local = ?`, [body[campo], idLocal]);
      if (!r.length) return `${campo} no pertenece a este local`;
    }
  }
  if (!body.fecha || !body.hora) return 'Faltan fecha y hora';
  return null;
}

router.post('/turnos', async (req, res, next) => {
  try {
    const error = await validarTurno(req.body, req.usuario.id_local);
    if (error) return res.status(400).json({ error });
    const { fecha, hora, id_cliente, id_peluquero, id_servicio } = req.body;
    const [x] = await db.query(
      'INSERT INTO turnos (id_local, fecha, hora, id_cliente, id_peluquero, id_servicio) VALUES (?, ?, ?, ?, ?, ?)',
      [req.usuario.id_local, fecha, hora, id_cliente || null, id_peluquero || null, id_servicio || null]
    );
    res.status(201).json({ id_turno: x.insertId });
  } catch (e) { next(e); }
});

router.put('/turnos/:id', async (req, res, next) => {
  try {
    const error = await validarTurno(req.body, req.usuario.id_local);
    if (error) return res.status(400).json({ error });
    const { fecha, hora, id_cliente, id_peluquero, id_servicio } = req.body;
    const [x] = await db.query(
      `UPDATE turnos SET fecha = ?, hora = ?, id_cliente = ?, id_peluquero = ?, id_servicio = ?
       WHERE id_turno = ? AND id_local = ?`,
      [fecha, hora, id_cliente || null, id_peluquero || null, id_servicio || null, req.params.id, req.usuario.id_local]
    );
    if (!x.affectedRows) return res.status(404).json({ error: 'Turno no encontrado' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/turnos/:id', async (req, res, next) => {
  try {
    const [x] = await db.query('DELETE FROM turnos WHERE id_turno = ? AND id_local = ?', [req.params.id, req.usuario.id_local]);
    if (!x.affectedRows) return res.status(404).json({ error: 'Turno no encontrado' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

/* ---------------- Ganancias (suma de precios de los turnos) ---------------- */
router.get('/ganancias', async (req, res, next) => {
  try {
    const formatos = { dia: '%Y-%m-%d', semana: '%x-S%v', mes: '%Y-%m', anio: '%Y' };
    const formato = formatos[req.query.periodo] || formatos.mes;
    const [rows] = await db.query(
      `SELECT DATE_FORMAT(t.fecha, ?) AS periodo, COUNT(*) AS turnos, COALESCE(SUM(s.precio), 0) AS total
       FROM turnos t LEFT JOIN servicios s ON s.id_servicio = t.id_servicio
       WHERE t.id_local = ? GROUP BY periodo ORDER BY periodo`, [formato, req.usuario.id_local]
    );
    res.json(rows);
  } catch (e) { next(e); }
});

/* ---------------- Usuarios del panel (admin / solo lectura) ---------------- */
router.get('/usuarios', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT id_usuario, nombre, apellido, correo, rol, estado FROM usuarios WHERE id_local = ? AND tipo = 'local'",
      [req.usuario.id_local]
    );
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/usuarios', async (req, res, next) => {
  try {
    const { nombre, apellido, correo, pass, rol } = req.body;
    if (!nombre || !correo || !pass || pass.length < 6) return res.status(400).json({ error: 'Datos incompletos (contraseña mínima de 6)' });
    const hash = await bcrypt.hash(pass, 10);
    const [x] = await db.query(
      "INSERT INTO usuarios (nombre, apellido, correo, pass, tipo, id_local, rol) VALUES (?, ?, ?, ?, 'local', ?, ?)",
      [nombre, apellido || null, correo.toLowerCase(), hash, req.usuario.id_local, rol === 'admin' ? 'admin' : 'lectura']
    );
    res.status(201).json({ id_usuario: x.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ese correo ya está registrado' });
    next(e);
  }
});

router.delete('/usuarios/:id', async (req, res, next) => {
  try {
    if (Number(req.params.id) === req.usuario.id_usuario) return res.status(400).json({ error: 'No podés borrar tu propio usuario' });
    const [x] = await db.query("DELETE FROM usuarios WHERE id_usuario = ? AND id_local = ? AND tipo = 'local'",
      [req.params.id, req.usuario.id_local]);
    if (!x.affectedRows) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
