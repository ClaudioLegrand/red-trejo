const express = require('express');
const pool = require('../db');

const router = express.Router();

// 1. Todas las categorías activas (Servicios y Clasificados)
router.get('/categorias', async (req, res) => {
  try {
    const [filas] = await pool.query(
      'SELECT id, tipo, grupo, slug, nombre, icono, claves, orden FROM categorias WHERE activa = TRUE ORDER BY tipo, orden'
    );
    res.json(filas);
  } catch (error) {
    console.error('Error en GET /categorias:', error);
    res.status(500).json({ error: 'Error al obtener categorías' });
  }
});

// 2. Datos fijos del pueblo: farmacia de turno de hoy, colectivos y emergencias
router.get('/pueblo', async (req, res) => {
  try {
    // Busca la farmacia de turno de hoy; si no hay cargada para hoy, trae la primera disponible
    const [farmacias] = await pool.query(`
      SELECT f.id, f.nombre, f.direccion, f.telefono
      FROM turnos_farmacia tf
      JOIN farmacias f ON tf.farmacia_id = f.id
      WHERE tf.fecha = CURDATE()
      LIMIT 1
    `);

    const [colectivosRows] = await pool.query(
      "SELECT id, sentido, DATE_FORMAT(hora, '%H:%i') AS hora, ciudad, dias FROM colectivos ORDER BY hora ASC"
    );

    const [emergencias] = await pool.query(
      'SELECT id, nombre, telefono FROM emergencias ORDER BY orden ASC, id ASC'
    );

    const colectivos = {
      entrada: colectivosRows
        .filter((c) => c.sentido === 'entrada')
        .map((c) => ({ id: c.id, hora: c.hora, origen: c.ciudad, dias: c.dias })),
      salida: colectivosRows
        .filter((c) => c.sentido === 'salida')
        .map((c) => ({ id: c.id, hora: c.hora, destino: c.ciudad, dias: c.dias })),
    };

    res.json({
      farmacia: farmacias[0] || null,
      colectivos,
      emergencias,
    });
  } catch (error) {
    console.error('Error en GET /pueblo:', error);
    res.status(500).json({ error: 'Error al obtener datos del pueblo' });
  }
});

// 3. Banners / Patrocinios activos y vigentes
router.get('/banners', async (req, res) => {
  try {
    const [filas] = await pool.query(`
      SELECT id, anunciante, titulo, detalle, etiqueta, sub, descripcion, condiciones, whatsapp, imagen_url AS imagen, vence
      FROM banners
      WHERE activo = TRUE AND vence >= CURDATE()
      ORDER BY id ASC
    `);
    res.json(filas);
  } catch (error) {
    console.error('Error en GET /banners:', error);
    res.status(500).json({ error: 'Error al obtener banners' });
  }
});

// 4. Listado de Servicios / Profesionales activos (de usuarios no suspendidos)
router.get('/profesionales', async (req, res) => {
  try {
    const [profesionales] = await pool.query(`
      SELECT
        p.id,
        c.slug AS categoriaSlug,
        c.nombre AS categoria,
        p.nombre,
        p.telefono,
        p.whatsapp,
        p.descripcion,
        p.direccion,
        p.horarios,
        p.disponibilidad,
        p.urgencias_24hs AS urgencias24,
        p.plan,
        p.verificado,
        p.promedio_estrellas AS promedio,
        p.total_calificaciones AS totalVotos,
        p.activo,
        u.nombre AS propietario
      FROM profesionales p
      JOIN categorias c ON p.categoria_id = c.id
      LEFT JOIN usuarios u ON p.usuario_id = u.id
      WHERE p.activo = TRUE AND (u.id IS NULL OR u.suspendido = FALSE)
      ORDER BY (p.plan = 'premium') DESC, p.promedio_estrellas DESC, p.id ASC
    `);

    // Traemos las fotos y las agrupamos por profesional_id
    const [fotos] = await pool.query(
      'SELECT profesional_id, url FROM profesional_fotos ORDER BY posicion ASC'
    );
    const fotosPorProf = {};
    for (const f of fotos) {
      if (!fotosPorProf[f.profesional_id]) fotosPorProf[f.profesional_id] = [];
      fotosPorProf[f.profesional_id].push(f.url);
    }

    const resultado = profesionales.map((p) => ({
      ...p,
      verificado: Boolean(p.verificado),
      urgencias24: Boolean(p.urgencias24),
      activo: Boolean(p.activo),
      promedio: Number(p.promedio),
      fotos: fotosPorProf[p.id] || [],
    }));

    res.json(resultado);
  } catch (error) {
    console.error('Error en GET /profesionales:', error);
    res.status(500).json({ error: 'Error al obtener profesionales' });
  }
});

// 5. Detalle de un profesional + sus reseñas aprobadas
router.get('/profesionales/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }

    const [filas] = await pool.query(`
      SELECT
        p.id,
        c.slug AS categoriaSlug,
        c.nombre AS categoria,
        p.nombre,
        p.telefono,
        p.whatsapp,
        p.descripcion,
        p.direccion,
        p.horarios,
        p.disponibilidad,
        p.urgencias_24hs AS urgencias24,
        p.plan,
        p.verificado,
        p.promedio_estrellas AS promedio,
        p.total_calificaciones AS totalVotos,
        p.activo
      FROM profesionales p
      JOIN categorias c ON p.categoria_id = c.id
      WHERE p.id = ?
    `, [id]);

    if (filas.length === 0) {
      return res.status(404).json({ error: 'Profesional no encontrado' });
    }

    const [fotos] = await pool.query(
      'SELECT url FROM profesional_fotos WHERE profesional_id = ? ORDER BY posicion ASC',
      [id]
    );

    const [comentarios] = await pool.query(`
      SELECT id, nombre_autor AS nombre, estrellas AS calificacion, comentario AS texto,
             DATE_FORMAT(creado_en, '%Y-%m-%d') AS fecha
      FROM calificaciones
      WHERE profesional_id = ? AND estado = 'aprobada'
      ORDER BY creado_en DESC
    `, [id]);

    const p = filas[0];
    res.json({
      ...p,
      verificado: Boolean(p.verificado),
      urgencias24: Boolean(p.urgencias24),
      activo: Boolean(p.activo),
      promedio: Number(p.promedio),
      fotos: fotos.map((f) => f.url),
      comentarios,
    });
  } catch (error) {
    console.error('Error en GET /profesionales/:id:', error);
    res.status(500).json({ error: 'Error al obtener el profesional' });
  }
});

// 6. Listado de Clasificados (Compra / Venta) activos
router.get('/clasificados', async (req, res) => {
  try {
    const [clasificados] = await pool.query(`
      SELECT
        cl.id,
        c.slug AS categoriaSlug,
        c.nombre AS categoria,
        cl.titulo,
        cl.precio,
        cl.estado,
        cl.barrio,
        cl.descripcion,
        cl.whatsapp,
        cl.activo,
        DATE_FORMAT(cl.creado_en, '%Y-%m-%d') AS fecha,
        u.nombre AS vendedor,
        u.nombre AS propietario
      FROM clasificados cl
      JOIN categorias c ON cl.categoria_id = c.id
      JOIN usuarios u ON cl.usuario_id = u.id
      WHERE cl.activo = TRUE AND u.suspendido = FALSE
      ORDER BY cl.creado_en DESC, cl.id DESC
    `);

    const [fotos] = await pool.query(
      'SELECT clasificado_id, url FROM clasificado_fotos ORDER BY posicion ASC'
    );
    const fotosPorClas = {};
    for (const f of fotos) {
      if (!fotosPorClas[f.clasificado_id]) fotosPorClas[f.clasificado_id] = [];
      fotosPorClas[f.clasificado_id].push(f.url);
    }

    const resultado = clasificados.map((cl) => ({
      ...cl,
      activo: Boolean(cl.activo),
      imagen: (fotosPorClas[cl.id] || [])[0] || null,
      fotos: fotosPorClas[cl.id] || [],
    }));

    res.json(resultado);
  } catch (error) {
    console.error('Error en GET /clasificados:', error);
    res.status(500).json({ error: 'Error al obtener clasificados' });
  }
});

module.exports = router;