// Rutas públicas: lo que ve cualquier persona sin iniciar sesión
const router = require('express').Router();
const db = require('../db');

const PORTADA = `(SELECT f.url FROM fotos_trabajo f WHERE f.id_trabajo = t.id_trabajo ORDER BY f.orden, f.id_foto LIMIT 1)`;
// Distancia en km (fórmula de Haversine)
const DISTANCIA = `(6371 * ACOS(LEAST(1, COS(RADIANS(?)) * COS(RADIANS(l.latitud)) * COS(RADIANS(l.longitud) - RADIANS(?))
                   + SIN(RADIANS(?)) * SIN(RADIANS(l.latitud)))))`;

/**
 * GET /api/buscar?q=fade&modo=general|zona&lat=-34.6&lng=-58.4&radio_km=20&pagina=1
 * general: locales mejor valorados primero
 * zona:    locales más cercanos primero (requiere lat y lng)
 */
router.get('/buscar', async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    const modo = req.query.modo === 'zona' ? 'zona' : 'general';
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const radio = parseFloat(req.query.radio_km) || 30;
    const porPagina = 24;
    const pagina = Math.max(1, parseInt(req.query.pagina, 10) || 1);

    if (modo === 'zona' && (Number.isNaN(lat) || Number.isNaN(lng))) {
      return res.status(400).json({ error: 'Para buscar por zona hace falta tu ubicación (lat y lng)' });
    }

    const where = [];
    const params = [];
    // "o similar": cada palabra buscada puede coincidir con el estilo genérico, el nombre o la descripción
    q.split(/\s+/).filter(Boolean).forEach((palabra) => {
      where.push('(t.estilo_generico LIKE ? OR t.nombre LIKE ? OR t.descripcion LIKE ?)');
      params.push(`%${palabra}%`, `%${palabra}%`, `%${palabra}%`);
    });

    let selectDist = 'NULL AS distancia_km';
    const selectParams = [];
    if (modo === 'zona') {
      selectDist = `${DISTANCIA} AS distancia_km`;
      selectParams.push(lat, lng, lat);
      where.push('l.latitud IS NOT NULL AND l.longitud IS NOT NULL');
    }

    const orden = modo === 'zona'
      ? 'distancia_km ASC, puntaje_local DESC'
      : 'puntaje_local IS NULL, puntaje_local DESC, t.creado_en DESC';

    const sql = `
      SELECT t.id_trabajo, t.nombre, t.estilo_generico, ${PORTADA} AS portada,
             l.id_local, l.nombre AS local_nombre, l.slug AS local_slug, l.zona, l.direccion,
             vl.puntaje AS puntaje_local, vl.cantidad_resenas, ${selectDist}
      FROM trabajos t
      JOIN locales l ON l.id_local = t.id_local
      LEFT JOIN v_puntaje_local vl ON vl.id_local = l.id_local
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ${modo === 'zona' ? 'HAVING distancia_km <= ?' : ''}
      ORDER BY ${orden}
      LIMIT ? OFFSET ?`;

    const allParams = [...selectParams, ...params];
    if (modo === 'zona') allParams.push(radio);
    allParams.push(porPagina + 1, (pagina - 1) * porPagina); // uno de más para saber si hay otra página

    const [rows] = await db.query(sql, allParams);
    res.json({ modo, pagina, hayMas: rows.length > porPagina, resultados: rows.slice(0, porPagina) });
  } catch (e) { next(e); }
});

// Sugerencias para el buscador: estilos genéricos que existen
router.get('/estilos', async (req, res, next) => {
  try {
    const q = `%${(req.query.q || '').trim()}%`;
    const [rows] = await db.query(
      `SELECT estilo_generico AS estilo, COUNT(*) AS trabajos FROM trabajos
       WHERE estilo_generico LIKE ? GROUP BY estilo_generico ORDER BY trabajos DESC LIMIT 10`, [q]
    );
    res.json(rows);
  } catch (e) { next(e); }
});

// Detalle de un estilo/trabajo
router.get('/trabajos/:id', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT t.*, l.nombre AS local_nombre, l.slug AS local_slug, l.direccion, l.zona,
              vl.puntaje AS puntaje_local,
              p.nombre AS peluquero_nombre, p.apellido AS peluquero_apellido, p.foto AS peluquero_foto,
              vp.puntaje AS puntaje_peluquero
       FROM trabajos t
       JOIN locales l ON l.id_local = t.id_local
       LEFT JOIN v_puntaje_local vl ON vl.id_local = l.id_local
       LEFT JOIN peluqueros p ON p.id_peluquero = t.id_peluquero
       LEFT JOIN v_puntaje_peluquero vp ON vp.id_peluquero = t.id_peluquero
       WHERE t.id_trabajo = ?`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Estilo no encontrado' });

    const [fotos] = await db.query(
      'SELECT id_foto, url, orden FROM fotos_trabajo WHERE id_trabajo = ? ORDER BY orden, id_foto', [req.params.id]
    );
    const [resenas] = await db.query(
      `SELECT r.id_resena, r.estrellas, r.comentario, r.creado_en,
              u.nombre AS usuario_nombre, u.foto_perfil AS usuario_foto,
              p.nombre AS peluquero_nombre
       FROM resenas r
       JOIN usuarios u ON u.id_usuario = r.id_usuario
       JOIN peluqueros p ON p.id_peluquero = r.id_peluquero
       WHERE r.id_trabajo = ? ORDER BY r.creado_en DESC LIMIT 50`, [req.params.id]
    );
    // Peluqueros del local, para elegir quién te atendió al dejar la reseña
    const [peluqueros] = await db.query(
      'SELECT id_peluquero, nombre, apellido FROM peluqueros WHERE id_local = ? AND activo = 1 ORDER BY nombre', [rows[0].id_local]
    );
    res.json({ ...rows[0], fotos, resenas, peluqueros });
  } catch (e) { next(e); }
});

// Perfil público de un local: datos, puntaje, peluqueros y carrete de trabajos
router.get('/locales/:slug', async (req, res, next) => {
  try {
    const [locales] = await db.query(
      `SELECT l.id_local, l.nombre, l.slug, l.descripcion, l.direccion, l.zona, l.latitud, l.longitud,
              l.telefono, l.instagram, l.foto_perfil, vl.puntaje, vl.cantidad_resenas
       FROM locales l LEFT JOIN v_puntaje_local vl ON vl.id_local = l.id_local
       WHERE l.slug = ?`, [req.params.slug]
    );
    if (!locales.length) return res.status(404).json({ error: 'Local no encontrado' });
    const local = locales[0];

    const [peluqueros] = await db.query(
      `SELECT p.id_peluquero, p.nombre, p.apellido, p.foto, vp.puntaje, vp.cantidad_resenas
       FROM peluqueros p LEFT JOIN v_puntaje_peluquero vp ON vp.id_peluquero = p.id_peluquero
       WHERE p.id_local = ? AND p.activo = 1 ORDER BY p.nombre`, [local.id_local]
    );
    const [trabajos] = await db.query(
      `SELECT t.id_trabajo, t.nombre, t.estilo_generico, ${PORTADA} AS portada
       FROM trabajos t WHERE t.id_local = ? ORDER BY t.creado_en DESC`, [local.id_local]
    );
    res.json({ ...local, peluqueros, trabajos });
  } catch (e) { next(e); }
});

// Reseñas de un local (lo que se ve en la pestaña "Reseñas" del perfil)
router.get('/locales/:slug/resenas', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id_resena, r.estrellas, r.comentario, r.creado_en,
              u.nombre AS usuario_nombre, u.foto_perfil AS usuario_foto,
              p.id_peluquero, p.nombre AS peluquero_nombre,
              t.id_trabajo, t.nombre AS trabajo_nombre, t.estilo_generico
       FROM resenas r
       JOIN locales l ON l.id_local = r.id_local
       JOIN usuarios u ON u.id_usuario = r.id_usuario
       JOIN peluqueros p ON p.id_peluquero = r.id_peluquero
       LEFT JOIN trabajos t ON t.id_trabajo = r.id_trabajo
       WHERE l.slug = ? ORDER BY r.creado_en DESC LIMIT 100`, [req.params.slug]
    );
    res.json(rows);
  } catch (e) { next(e); }
});

module.exports = router;
