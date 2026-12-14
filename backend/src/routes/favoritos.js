// Favoritos: estilos guardados por el usuario (solo usuarios de la web con sesión)
const router = require('express').Router();
const db = require('../db');
const { requiereLogin, soloCliente } = require('../middleware/auth');

router.use(requiereLogin, soloCliente);

// Lista completa con datos para mostrar en el perfil
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT t.id_trabajo, t.nombre, t.estilo_generico,
              (SELECT f.url FROM fotos_trabajo f WHERE f.id_trabajo = t.id_trabajo ORDER BY f.orden, f.id_foto LIMIT 1) AS portada,
              l.nombre AS local_nombre, l.slug AS local_slug, l.zona, vl.puntaje AS puntaje_local
       FROM favoritos fa
       JOIN trabajos t ON t.id_trabajo = fa.id_trabajo
       JOIN locales l ON l.id_local = t.id_local
       LEFT JOIN v_puntaje_local vl ON vl.id_local = l.id_local
       WHERE fa.id_usuario = ? ORDER BY fa.creado_en DESC`, [req.usuario.id_usuario]
    );
    res.json(rows);
  } catch (e) { next(e); }
});

// Solo los ids, para marcar el corazón en las tarjetas
router.get('/ids', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT id_trabajo FROM favoritos WHERE id_usuario = ?', [req.usuario.id_usuario]);
    res.json(rows.map((r) => r.id_trabajo));
  } catch (e) { next(e); }
});

router.post('/:idTrabajo', async (req, res, next) => {
  try {
    const [t] = await db.query('SELECT 1 FROM trabajos WHERE id_trabajo = ?', [req.params.idTrabajo]);
    if (!t.length) return res.status(404).json({ error: 'Estilo no encontrado' });
    await db.query('INSERT IGNORE INTO favoritos (id_usuario, id_trabajo) VALUES (?, ?)', [req.usuario.id_usuario, req.params.idTrabajo]);
    res.status(201).json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/:idTrabajo', async (req, res, next) => {
  try {
    await db.query('DELETE FROM favoritos WHERE id_usuario = ? AND id_trabajo = ?', [req.usuario.id_usuario, req.params.idTrabajo]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
