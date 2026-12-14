// Reseñas: solo usuarios de la web con sesión iniciada
const router = require('express').Router();
const db = require('../db');
const { requiereLogin, soloCliente } = require('../middleware/auth');

router.use(requiereLogin, soloCliente);

// Dejar una reseña: puntúa a un peluquero (y opcionalmente el estilo que le hicieron)
router.post('/', async (req, res, next) => {
  try {
    const { id_peluquero, id_trabajo, comentario } = req.body;
    const estrellas = parseInt(req.body.estrellas, 10);
    if (!id_peluquero) return res.status(400).json({ error: 'Elegí qué peluquero te atendió' });
    if (!(estrellas >= 1 && estrellas <= 5)) return res.status(400).json({ error: 'La puntuación va de 1 a 5 estrellas' });

    const [pel] = await db.query('SELECT id_local FROM peluqueros WHERE id_peluquero = ? AND activo = 1', [id_peluquero]);
    if (!pel.length) return res.status(404).json({ error: 'Peluquero no encontrado' });
    const idLocal = pel[0].id_local;

    if (id_trabajo) {
      const [tr] = await db.query('SELECT 1 FROM trabajos WHERE id_trabajo = ? AND id_local = ?', [id_trabajo, idLocal]);
      if (!tr.length) return res.status(400).json({ error: 'Ese estilo no es de este local' });
    }

    const [r] = await db.query(
      'INSERT INTO resenas (id_usuario, id_local, id_peluquero, id_trabajo, estrellas, comentario) VALUES (?, ?, ?, ?, ?, ?)',
      [req.usuario.id_usuario, idLocal, id_peluquero, id_trabajo || null, estrellas, comentario || null]
    );
    res.status(201).json({ id_resena: r.insertId });
  } catch (e) { next(e); }
});

// Historial de reseñas del usuario (para su perfil)
router.get('/mias', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id_resena, r.estrellas, r.comentario, r.creado_en,
              l.nombre AS local_nombre, l.slug AS local_slug,
              p.nombre AS peluquero_nombre,
              t.id_trabajo, t.nombre AS trabajo_nombre, t.estilo_generico
       FROM resenas r
       JOIN locales l ON l.id_local = r.id_local
       JOIN peluqueros p ON p.id_peluquero = r.id_peluquero
       LEFT JOIN trabajos t ON t.id_trabajo = r.id_trabajo
       WHERE r.id_usuario = ? ORDER BY r.creado_en DESC`, [req.usuario.id_usuario]
    );
    res.json(rows);
  } catch (e) { next(e); }
});

// Editar o borrar una reseña propia
router.put('/:id', async (req, res, next) => {
  try {
    const estrellas = parseInt(req.body.estrellas, 10);
    if (!(estrellas >= 1 && estrellas <= 5)) return res.status(400).json({ error: 'La puntuación va de 1 a 5 estrellas' });
    const [r] = await db.query(
      'UPDATE resenas SET estrellas = ?, comentario = ? WHERE id_resena = ? AND id_usuario = ?',
      [estrellas, req.body.comentario || null, req.params.id, req.usuario.id_usuario]
    );
    if (!r.affectedRows) return res.status(404).json({ error: 'Reseña no encontrada' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const [r] = await db.query('DELETE FROM resenas WHERE id_resena = ? AND id_usuario = ?',
      [req.params.id, req.usuario.id_usuario]);
    if (!r.affectedRows) return res.status(404).json({ error: 'Reseña no encontrada' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
