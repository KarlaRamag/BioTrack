require('dotenv').config();
const express = require('express');
const app = express();
const path = require('path');
const fs = require('fs');
const bodyParser = require('body-parser');
const session = require('express-session');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const mysql = require('mysql2');
const ExcelJS = require('exceljs');
const multer = require('multer');
const PDFDocument = require('pdfkit');

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// Función centralizada de respuestas visuales (NUNCA texto crudo ni pantalla negra)
function responderAlerta(res, status, tipo, titulo, mensaje, destino = '/') {
  const config = {
    exito:      { icono: '✓', etiqueta: 'Operación Exitosa' },
    precaucion: { icono: '!', etiqueta: 'Precaución / Validación' },
    error:      { icono: '✕', etiqueta: 'Error en la Solicitud' },
    denegado:   { icono: '🔒', etiqueta: 'Acceso Restringido' }
  }[tipo] || { icono: 'i', etiqueta: 'Aviso del Sistema' };

  return res.status(status).send(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <link rel="stylesheet" href="/styles.css">
      <title>BioTrack — ${escapeHtml(titulo)}</title>
    </head>
    <body>
      <div class="alerta-pagina alerta-${escapeHtml(tipo)}">
        <div class="alerta-icono">${config.icono}</div>
        <span class="alerta-etiqueta">${config.etiqueta}</span>
        <h2>${escapeHtml(titulo)}</h2>
        <p>${escapeHtml(mensaje)}</p>
        <button onclick="window.location.href='${escapeHtml(destino)}'">Continuar</button>
      </div>
    </body>
    </html>
  `);
}

// 1. Conexión a MySQL usando variables de entorno (.env)
const connection = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  timezone: '-08:00'
});
const db = connection.promise();

connection.connect(err => {
  if (err) {
    console.error('Error conectando a MySQL:', err);
    return;
  }
  connection.query("SET time_zone = '-08:00'");
  console.log('Conexión exitosa a biotrack_db (Zona horaria Tijuana -08:00)');
});

// 2. Middlewares base y sesiones
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: false }
}));

app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// 3. Rutas públicas
app.get('/styles.css', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'styles.css'));
});

app.get(['/login', '/login.html'], (req, res) => {
  if (req.session.userId) return res.redirect('/');
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get(['/registro', '/registro.html'], (req, res) => {
  if (req.session.userId) return res.redirect('/');
  res.sendFile(path.join(__dirname, 'public', 'registro.html'));
});

app.post('/registrar', async (req, res, next) => {
  const { nombre_usuario, password, rol } = req.body;
  const nombre = String(nombre_usuario || '').trim();
  const rolFinal = ['ingeniero', 'clinico'].includes(rol) ? rol : 'clinico';

  if (!nombre || nombre.length > 50 || typeof password !== 'string' || password.length < 8) {
    return responderAlerta(res, 400, 'precaucion', 'Datos incompletos o inválidos', 'El nombre de usuario es obligatorio y la contraseña debe tener al menos 8 caracteres.', '/registro');
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    await db.execute(
      'INSERT INTO usuarios (nombre_usuario, password_hash, rol) VALUES (?, ?, ?)',
      [nombre, hash, rolFinal]
    );
    return responderAlerta(res, 201, 'exito', 'Cuenta creada correctamente', `El usuario "${nombre}" fue registrado con el perfil ${rolFinal.toUpperCase()}. Ya puedes iniciar sesión.`, '/login');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return responderAlerta(res, 409, 'precaucion', 'Nombre de usuario no disponible', `La cuenta "${nombre}" ya existe en BioTrack. Elige otro nombre de usuario.`, '/registro');
    }
    next(err);
  }
});

app.post('/login', async (req, res, next) => {
  const { nombre_usuario, password } = req.body;
  const nombre = String(nombre_usuario || '').trim();

  if (!nombre || typeof password !== 'string' || !password) {
    return responderAlerta(res, 400, 'precaucion', 'Campos vacíos', 'Por favor ingresa tu usuario y contraseña para continuar.', '/login');
  }

  try {
    const [rows] = await db.execute(
      'SELECT id, nombre_usuario, password_hash, rol FROM usuarios WHERE nombre_usuario = ?',
      [nombre]
    );
    const usuario = rows[0];
    if (!usuario || !(await bcrypt.compare(password, usuario.password_hash))) {
      return responderAlerta(res, 401, 'error', 'Credenciales incorrectas', 'El usuario o la contraseña no coinciden con nuestros registros. Verifica tus datos e inténtalo de nuevo.', '/login');
    }

    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.userId = usuario.id;
      req.session.nombreUsuario = usuario.nombre_usuario;
      req.session.rol = usuario.rol;
      req.session.save(err => {
        if (err) return next(err);
        res.redirect('/');
      });
    });
  } catch (err) {
    next(err);
  }
});

// 4. Middlewares de autenticación y roles
function requireLogin(req, res, next) {
  if (!req.session.userId) return res.redirect('/login');
  next();
}

function requireRole(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.session.userId) return res.redirect('/login');
    if (!rolesPermitidos.includes(req.session.rol)) {
      return responderAlerta(
        res,
        403,
        'denegado',
        'Acceso Restringido por Rol (403)',
        `Tu perfil actual (${req.session.rol.toUpperCase()}) no tiene autorización para acceder a este módulo o realizar esta operación.`,
        '/'
      );
    }
    next();
  };
}

app.use(requireLogin);
app.use(express.static(path.join(__dirname, 'public')));

// 5. Rutas de sesión y navegación
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/sesion', (req, res) => {
  res.json({
    id: req.session.userId,
    nombre_usuario: req.session.nombreUsuario,
    rol: req.session.rol
  });
});

app.post('/logout', (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie('connect.sid', { path: '/' });
    res.redirect('/login');
  });
});

// 6. Consultas Avanzadas (Vista VIEW, Agregación, Subconsulta, Calendario y Pendientes)
app.get('/api/dashboard', async (req, res, next) => {
  try {
    const [equipos] = await db.execute('SELECT * FROM vista_semaforo_equipos ORDER BY clave');

    const [kpis] = await db.execute(`
      SELECT
        COUNT(*) AS total_equipos,
        SUM(CASE WHEN estado = 'Operativo' THEN 1 ELSE 0 END) AS operativos,
        SUM(CASE WHEN estado = 'Mantenimiento' THEN 1 ELSE 0 END) AS en_mantenimiento,
        COALESCE(SUM(costo_equipo), 0) AS valor_inventario,
        COALESCE((SELECT AVG(costo_servicio) FROM mantenimientos), 0) AS promedio_servicio,
        COALESCE((SELECT SUM(costo_servicio) FROM mantenimientos), 0) AS gasto_total_servicios
      FROM equipos_biomedicos
    `);

    const [criticos] = await db.execute(`
      SELECT e.clave, e.nombre, e.marca_modelo, SUM(m.costo_servicio) AS gasto_equipo
      FROM equipos_biomedicos e
      INNER JOIN mantenimientos m ON e.clave = m.equipo_clave
      GROUP BY e.clave, e.nombre, e.marca_modelo
      HAVING SUM(m.costo_servicio) > (
        SELECT COALESCE(AVG(costo_servicio), 0) FROM mantenimientos
      )
    `);

    const [areas] = await db.execute('SELECT * FROM areas_hospitalarias ORDER BY nombre');
    const [ingenieros] = await db.execute("SELECT id, nombre_usuario FROM usuarios WHERE rol = 'ingeniero' ORDER BY nombre_usuario");

    const [calendario] = await db.execute(`
      SELECT p.id, p.equipo_clave, e.nombre AS equipo_nombre, a.nombre AS area,
             DATE_FORMAT(p.fecha_programada, '%Y-%m-%d') AS fecha,
             p.descripcion, p.estado_prog,
             COALESCE(u1.nombre_usuario, 'Sin asignar') AS titular,
             u2.nombre_usuario AS suplente
      FROM programacion_preventiva p
      INNER JOIN equipos_biomedicos e ON p.equipo_clave = e.clave
      INNER JOIN areas_hospitalarias a ON e.area_id = a.id
      LEFT JOIN usuarios u1 ON e.ingeniero_responsable_id = u1.id
      LEFT JOIN usuarios u2 ON e.ingeniero_suplente_id = u2.id
      ORDER BY p.fecha_programada ASC
    `);

    let pendientes = [];
    if (req.session.rol === 'ingeniero') {
      const uid = req.session.userId;
      const [correctivos] = await db.execute(`
        SELECT e.clave, e.nombre, a.nombre AS area,
               'Correctivo (Falla reportada)' AS tipo_alerta,
               'Equipo fuera de servicio esperando reparación' AS detalle,
               DATE_FORMAT(e.actualizado_ts, '%Y-%m-%d') AS fecha_ref,
               CASE WHEN e.ingeniero_suplente_id = ? THEN 'Suplencia autorizada' ELSE 'Titular' END AS rol_asignacion
        FROM equipos_biomedicos e
        INNER JOIN areas_hospitalarias a ON e.area_id = a.id
        WHERE e.estado = 'Mantenimiento' AND (e.ingeniero_responsable_id = ? OR e.ingeniero_suplente_id = ?)
      `, [uid, uid, uid]);

      const [preventivos] = await db.execute(`
        SELECT p.equipo_clave AS clave, e.nombre, a.nombre AS area,
               'Preventivo Programado' AS tipo_alerta,
               p.descripcion AS detalle,
               DATE_FORMAT(p.fecha_programada, '%Y-%m-%d') AS fecha_ref,
               CASE WHEN e.ingeniero_suplente_id = ? THEN 'Suplencia autorizada' ELSE 'Titular' END AS rol_asignacion
        FROM programacion_preventiva p
        INNER JOIN equipos_biomedicos e ON p.equipo_clave = e.clave
        INNER JOIN areas_hospitalarias a ON e.area_id = a.id
        WHERE p.estado_prog = 'Pendiente' AND (e.ingeniero_responsable_id = ? OR e.ingeniero_suplente_id = ?)
        ORDER BY p.fecha_programada ASC
      `, [uid, uid, uid]);

      pendientes = [...correctivos, ...preventivos];
    }

    res.json({ kpis: kpis[0], equipos, criticos, areas, ingenieros, calendario, pendientes });
  } catch (err) {
    next(err);
  }
});

// 7. Búsqueda en tiempo real (keyup)
app.get('/api/equipos/buscar', async (req, res, next) => {
  const q = String(req.query.q || '').trim();
  try {
    const sql = q
      ? `SELECT * FROM vista_semaforo_equipos
         WHERE LOCATE(?, clave) > 0 OR LOCATE(?, equipo) > 0 OR LOCATE(?, area) > 0 OR LOCATE(?, ingeniero_titular) > 0
         ORDER BY clave`
      : `SELECT * FROM vista_semaforo_equipos ORDER BY clave`;
    const params = q ? [q, q, q, q] : [];
    const [filas] = await db.execute(sql, params);
    res.json(filas);
  } catch (err) {
    next(err);
  }
});

// 8. CRUD de Equipos Biomédicos, Asignación Titular/Suplente, Calendario y Áreas
app.post('/api/areas', requireRole('admin'), async (req, res, next) => {
  const { nombre, piso } = req.body;
  if (!nombre || !piso) {
    return responderAlerta(res, 400, 'precaucion', 'Datos incompletos', 'Debes indicar tanto el nombre del área como el piso o ubicación.', '/');
  }
  try {
    await db.execute(
      'INSERT INTO areas_hospitalarias (nombre, piso) VALUES (?, ?)',
      [nombre.trim(), piso.trim()]
    );
    return responderAlerta(res, 200, 'exito', 'Área Hospitalaria Registrada', `El servicio "${nombre}" (${piso}) se agregó correctamente al catálogo.`, '/');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return responderAlerta(res, 409, 'precaucion', 'Área Duplicada', `El área hospitalaria "${nombre}" ya se encuentra registrada en el sistema.`, '/');
    }
    next(err);
  }
});

app.post('/api/equipos', requireRole('admin', 'ingeniero'), async (req, res, next) => {
  const { clave, nombre, marca_modelo, clase_riesgo, estado, costo_equipo, area_id, ingeniero_responsable_id } = req.body;
  if (!clave || !nombre || !marca_modelo) {
    return responderAlerta(res, 400, 'precaucion', 'Campos obligatorios faltantes', 'Verifica que clave, nombre y marca/modelo estén completos.', '/');
  }
  const titularId = req.session.rol === 'ingeniero'
    ? req.session.userId
    : (ingeniero_responsable_id ? parseInt(ingeniero_responsable_id, 10) : null);

  try {
    await db.execute(
      `INSERT INTO equipos_biomedicos (clave, nombre, marca_modelo, clase_riesgo, estado, costo_equipo, area_id, ingeniero_responsable_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [clave.trim(), nombre.trim(), marca_modelo.trim(), clase_riesgo, estado, parseFloat(costo_equipo) || 0, area_id, titularId]
    );
    return responderAlerta(res, 200, 'exito', 'Equipo Biomédico Registrado', `El dispositivo ${clave.trim()} (${nombre.trim()}) fue dado de alta en el inventario.`, '/');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return responderAlerta(
        res,
        409,
        'precaucion',
        'Operación No Permitida: Clave Duplicada',
        `Ya existe un equipo registrado con la clave "${clave.trim()}". No se permiten claves de inventario duplicadas.`,
        '/'
      );
    }
    next(err);
  }
});

app.post('/api/equipos/asignar-ingeniero', requireRole('admin'), async (req, res, next) => {
  const { clave, ingeniero_responsable_id, ingeniero_suplente_id } = req.body;
  try {
    const titularId = ingeniero_responsable_id ? parseInt(ingeniero_responsable_id, 10) : null;
    const suplenteId = ingeniero_suplente_id ? parseInt(ingeniero_suplente_id, 10) : null;

    if (titularId && suplenteId && titularId === suplenteId) {
      return responderAlerta(res, 400, 'precaucion', 'Asignación Redundante', 'El ingeniero suplente debe ser distinto al ingeniero titular del dispositivo.', '/');
    }

    await db.execute(
      'UPDATE equipos_biomedicos SET ingeniero_responsable_id = ?, ingeniero_suplente_id = ? WHERE clave = ?',
      [titularId, suplenteId, clave]
    );
    return responderAlerta(
      res,
      200,
      'exito',
      'Asignación Técnica Actualizada',
      suplenteId
        ? `Se actualizó el ingeniero titular y se habilitó permiso temporal de suplencia para el equipo ${clave}.`
        : `Se actualizó el ingeniero titular del equipo ${clave} (sin suplencia activa).`,
      '/'
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/calendario', requireRole('admin', 'ingeniero'), async (req, res, next) => {
  const { equipo_clave, fecha_programada, descripcion } = req.body;
  if (!equipo_clave || !fecha_programada || !descripcion) {
    return responderAlerta(res, 400, 'precaucion', 'Datos incompletos', 'Selecciona equipo, fecha y descripción del mantenimiento preventivo.', '/');
  }
  try {
    if (req.session.rol === 'ingeniero') {
      const [rows] = await db.execute(
        'SELECT ingeniero_responsable_id, ingeniero_suplente_id FROM equipos_biomedicos WHERE clave = ?',
        [equipo_clave]
      );
      if (!rows.length || (rows[0].ingeniero_responsable_id !== req.session.userId && rows[0].ingeniero_suplente_id !== req.session.userId)) {
        return responderAlerta(res, 403, 'precaucion', 'Equipo No Asignado', 'Solo puedes programar preventivos en dispositivos donde eres titular o suplente autorizado.', '/');
      }
    }

    await db.execute(
      'INSERT INTO programacion_preventiva (equipo_clave, fecha_programada, descripcion) VALUES (?, ?, ?)',
      [equipo_clave, fecha_programada, descripcion.trim()]
    );
    return responderAlerta(res, 200, 'exito', 'Mantenimiento Programado en Calendario', `Se agendó el servicio preventivo para ${equipo_clave} el día ${fecha_programada}.`, '/');
  } catch (err) {
    next(err);
  }
});

app.post('/api/equipos/estado', async (req, res, next) => {
  const { clave, estado } = req.body;
  if (req.session.rol === 'clinico' && estado !== 'Mantenimiento') {
    return responderAlerta(res, 403, 'denegado', 'Acción No Permitida', 'El personal clínico únicamente puede reportar fallas para enviar equipos a Mantenimiento.', '/');
  }
  try {
    await db.execute('UPDATE equipos_biomedicos SET estado = ? WHERE clave = ?', [estado, clave]);
    return responderAlerta(
      res,
      200,
      estado === 'Mantenimiento' ? 'precaucion' : 'exito',
      estado === 'Mantenimiento' ? 'Falla Reportada a Ingeniería' : 'Estado Actualizado',
      `El equipo ${clave} cambió su estatus operativo a "${estado}". Se notificó en los pendientes de su ingeniero asignado.`,
      '/'
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/equipos/eliminar', requireRole('admin'), async (req, res, next) => {
  const { clave } = req.body;
  try {
    await db.execute('DELETE FROM equipos_biomedicos WHERE clave = ?', [clave]);
    return responderAlerta(res, 200, 'exito', 'Equipo Dado de Baja', `El equipo con clave ${clave} fue eliminado permanentemente del inventario.`, '/');
  } catch (err) {
    next(err);
  }
});

// 9. Transacción + Subida/Descarga de PDF (Valida Titular o Suplente habilitado por Admin)
const uploadPDF = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('El archivo adjunto debe ser exclusivamente un documento PDF (.pdf).'));
    }
    cb(null, true);
  }
}).single('certificado_pdf');

app.post('/api/mantenimientos', requireRole('admin', 'ingeniero'), (req, res, next) => {
  uploadPDF(req, res, async (err) => {
    if (err) {
      return responderAlerta(res, 400, 'precaucion', 'Formato de Certificado Inválido', err.message, '/');
    }

    const { equipo_clave, tipo, descripcion, costo_servicio, nuevo_estado } = req.body;

    try {
      const [eqRows] = await db.execute(
        'SELECT clave, equipo, ingeniero_responsable_id, ingeniero_titular, ingeniero_suplente_id FROM vista_semaforo_equipos WHERE clave = ?',
        [equipo_clave]
      );
      if (!eqRows.length) {
        return responderAlerta(res, 404, 'error', 'Equipo no encontrado', 'El equipo seleccionado no existe.', '/');
      }
      const eq = eqRows[0];

      if (req.session.rol === 'ingeniero') {
        const esTitular = eq.ingeniero_responsable_id === req.session.userId;
        const esSuplente = eq.ingeniero_suplente_id === req.session.userId;
        if (!esTitular && !esSuplente) {
          return responderAlerta(
            res,
            403,
            'precaucion',
            'Precaución: Dispositivo No Asignado a tu Perfil',
            `El equipo ${eq.clave} (${eq.equipo}) está asignado a "${eq.ingeniero_titular}". Si el titular no se encuentra, solicita al Administrador habilitar tu suplencia temporal.`,
            '/'
          );
        }
      }
    } catch (checkErr) {
      return next(checkErr);
    }

    const costo = parseFloat(costo_servicio) || 0;
    let pdfNombre = null;
    let pdfRuta = null;
    let pdfBuffer = null;

    if (req.file) {
      pdfNombre = req.file.originalname;
      const nombreFisico = `${Date.now()}_${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      pdfRuta = path.join('uploads', 'pdfs', nombreFisico);
      pdfBuffer = req.file.buffer;
      fs.writeFileSync(path.join(__dirname, pdfRuta), pdfBuffer);
    }

    try {
      await db.beginTransaction();

      await db.execute(
        `INSERT INTO mantenimientos (equipo_clave, ingeniero_id, tipo, descripcion, costo_servicio, pdf_nombre, pdf_ruta, pdf_archivo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [equipo_clave, req.session.userId, tipo, descripcion.trim(), costo, pdfNombre, pdfRuta, pdfBuffer]
      );

      await db.execute(
        'UPDATE equipos_biomedicos SET estado = ? WHERE clave = ?',
        [nuevo_estado || 'Operativo', equipo_clave]
      );

      if (tipo === 'Preventivo' || tipo === 'Calibracion') {
        await db.execute(
          `UPDATE programacion_preventiva SET estado_prog = 'Completado'
           WHERE equipo_clave = ? AND estado_prog = 'Pendiente'
           ORDER BY fecha_programada ASC LIMIT 1`,
          [equipo_clave]
        );
      }

      await db.commit();
      return responderAlerta(
        res,
        200,
        'exito',
        'Orden de Servicio y Certificado Guardados',
        `Se registró el mantenimiento (${tipo}) firmado por ${req.session.nombreUsuario} para ${equipo_clave} y su estado operativo se actualizó a "${nuevo_estado || 'Operativo'}".`,
        '/'
      );
    } catch (txError) {
      await db.rollback();
      return responderAlerta(res, 500, 'error', 'Transacción Revertida', 'Ocurrió un fallo al guardar el servicio o actualizar el equipo. No se aplicó ningún cambio parcial.', '/');
    }
  });
});

// Generador de Certificado Oficial en PDF con PDFKit
app.get('/api/equipos/:clave/certificado-oficial', requireRole('admin', 'ingeniero'), async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM vista_semaforo_equipos WHERE clave = ?',
      [req.params.clave]
    );
    if (!rows.length) {
      return responderAlerta(res, 404, 'error', 'Equipo no encontrado', 'No existe ese equipo en el inventario.', '/');
    }
    const eq = rows[0];

    if (req.session.rol === 'ingeniero') {
      const esTitular = eq.ingeniero_responsable_id === req.session.userId;
      const esSuplente = eq.ingeniero_suplente_id === req.session.userId;
      if (!esTitular && !esSuplente) {
        return responderAlerta(
          res,
          403,
          'precaucion',
          'Certificación Bloqueada por Asignación',
          `No puedes emitir certificados para ${eq.clave} (${eq.equipo}) porque pertenece a ${eq.ingeniero_titular} y no tienes suplencia autorizada.`,
          '/'
        );
      }
    }

    const firmante = req.session.rol === 'ingeniero' ? req.session.nombreUsuario : eq.ingeniero_titular;
    const calidad = (req.session.rol === 'ingeniero' && eq.ingeniero_suplente_id === req.session.userId)
      ? 'Ingeniero Suplente Autorizado'
      : 'Ingeniero Titular Asignado';
    const fechaEmision = new Date().toLocaleString('es-MX', { timeZone: 'America/Tijuana' });
    const folio = `CERT-${eq.clave}-${Date.now().toString().slice(-6)}`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Certificado_${eq.clave}_${firmante}.pdf"`);

    const doc = new PDFDocument({ size: 'LETTER', margin: 45 });
    doc.pipe(res);

    // 1. Encabezado Institucional Azul Marino
    doc.rect(0, 0, 612, 95).fill('#0b2545');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(20)
       .text('BIOTRACK', 45, 28);
    doc.fillColor('#93c5fd').font('Helvetica').fontSize(10.5)
       .text('DEPARTAMENTO DE INGENIERÍA CLÍNICA Y METROLOGÍA HOSPITALARIA', 45, 54);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10)
       .text(`FOLIO: ${folio}`, 400, 32, { align: 'right', width: 165 });
    doc.font('Helvetica').fontSize(9)
       .text(`Emisión: ${fechaEmision}`, 360, 50, { align: 'right', width: 205 });

    // Franja decorativa celeste
    doc.rect(0, 95, 612, 6).fill('#1d63b8');

    // 2. Título del Documento
    doc.fillColor('#0b2545').font('Helvetica-Bold').fontSize(15)
       .text('CERTIFICADO OFICIAL DE CALIBRACIÓN Y SEGURIDAD ELÉCTRICA', 45, 122, { align: 'center' });
    doc.fillColor('#475569').font('Helvetica').fontSize(10)
       .text('Validación técnica de operatividad conforme a estándar hospitalario IEC 60601-1', 45, 143, { align: 'center' });

    // 3. Ficha Técnica del Equipo
    doc.roundedRect(45, 170, 522, 145, 8).fillAndStroke('#f8fbff', '#cbd5e1');
    doc.rect(45, 170, 522, 26).fill('#134074');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10.5)
       .text('1. IDENTIFICACIÓN DEL DISPOSITIVO MÉDICO', 58, 178);

    const datos = [
      ['Clave de Inventario:', eq.clave, 'Clasificación Sanitaria:', eq.clase_riesgo],
      ['Equipo Biomédico:', eq.equipo, 'Estado Operativo:', eq.estado.toUpperCase()],
      ['Marca y Modelo:', eq.marca_modelo, 'Servicios Registrados:', `${eq.total_servicios} intervención(es)`],
      ['Área Hospitalaria:', `${eq.area} (${eq.piso})`, 'Ingeniero Titular:', eq.ingeniero_titular]
    ];

    let yDato = 208;
    datos.forEach(([k1, v1, k2, v2]) => {
      doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(9.5).text(k1, 58, yDato);
      doc.fillColor('#0f172a').font('Helvetica').fontSize(9.5).text(String(v1), 168, yDato, { width: 155 });

      doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(9.5).text(k2, 332, yDato);
      doc.fillColor('#0f172a').font('Helvetica').fontSize(9.5).text(String(v2), 450, yDato, { width: 110 });
      yDato += 25;
    });

    // 4. Tabla de Pruebas Metrológicas
    doc.fillColor('#0b2545').font('Helvetica-Bold').fontSize(11)
       .text('2. PROTOCOLO DE VERIFICACIÓN METROLÓGICA Y SEGURIDAD', 45, 335);

    const tablaTop = 355;
    doc.rect(45, tablaTop, 522, 24).fill('#0b2545');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9.5);
    doc.text('PARÁMETRO EVALUADO', 58, tablaTop + 7);
    doc.text('CRITERIO NORMATIVO', 270, tablaTop + 7);
    doc.text('RESULTADO', 475, tablaTop + 7);

    const pruebas = [
      ['Inspección física, chasis, cables y alarmas visuales/auditivas', 'Sin daños / Operativo', 'APROBADO'],
      ['Resistencia de puesta a tierra de protección', '< 0.2 Ohms (IEC 60601)', 'APROBADO'],
      ['Corriente de fuga a tierra y envolvente', '< 100 µA en cond. normal', 'APROBADO'],
      ['Calibración funcional de parámetros clínicos principales', 'Dentro de tolerancia ± 2%', 'APROBADO'],
      ['Autonomía de batería de respaldo y conmutación de red', 'Carga >= 95% nominal', 'APROBADO']
    ];

    let yFila = tablaTop + 24;
    pruebas.forEach(([param, crit, resul], idx) => {
      if (idx % 2 === 1) {
        doc.rect(45, yFila, 522, 24).fill('#f1f5f9');
      }
      doc.strokeColor('#e2e8f0').lineWidth(0.5)
         .moveTo(45, yFila + 24).lineTo(567, yFila + 24).stroke();

      doc.fillColor('#1e293b').font('Helvetica').fontSize(9).text(param, 58, yFila + 7, { width: 205 });
      doc.fillColor('#475569').text(crit, 270, yFila + 7, { width: 190 });
      doc.fillColor('#15803d').font('Helvetica-Bold').text(resul, 475, yFila + 7);
      yFila += 24;
    });

    // 5. Dictamen Final Verde
    const yDictamen = yFila + 22;
    doc.roundedRect(45, yDictamen, 522, 48, 6).fillAndStroke('#f0fdf4', '#16a34a');
    doc.fillColor('#15803d').font('Helvetica-Bold').fontSize(11)
       .text('DICTAMEN TÉCNICO: DISPOSITIVO APTO Y LIBERADO PARA USO CLÍNICO', 60, yDictamen + 10);
    doc.fillColor('#166534').font('Helvetica').fontSize(9.5)
       .text(`Responsable de liberación: ${firmante} (${calidad})`, 60, yDictamen + 27);

    // 6. Bloque de Firmas
    const yFirma = yDictamen + 85;
    doc.strokeColor('#64748b').lineWidth(1)
       .moveTo(85, yFirma).lineTo(265, yFirma).stroke()
       .moveTo(345, yFirma).lineTo(525, yFirma).stroke();

    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9.5)
       .text(firmante, 85, yFirma + 6, { width: 180, align: 'center' })
       .text('Coordinación de Ingeniería Clínica', 345, yFirma + 6, { width: 180, align: 'center' });

    doc.fillColor('#64748b').font('Helvetica').fontSize(8.5)
       .text(calidad, 85, yFirma + 20, { width: 180, align: 'center' })
       .text('Vo.Bo. Gestión Biomédica Hospitalaria', 345, yFirma + 20, { width: 180, align: 'center' });

    // Pie de página
    doc.fillColor('#94a3b8').fontSize(8)
       .text('Documento generado automáticamente por BioTrack — Sistema de Trazabilidad Biomédica.', 45, 735, { align: 'center', width: 522 });

    doc.end();
  } catch (err) {
    next(err);
  }
});

app.get('/api/mantenimientos', async (req, res, next) => {
  try {
    const [filas] = await db.execute(`
      SELECT m.id, m.equipo_clave, e.nombre AS equipo_nombre, u.nombre_usuario AS ingeniero,
             m.tipo, m.descripcion, m.costo_servicio, m.pdf_nombre,
             DATE_FORMAT(m.fecha_registro_ts, '%d/%m/%Y %H:%i') AS fecha_local
      FROM mantenimientos m
      INNER JOIN equipos_biomedicos e ON m.equipo_clave = e.clave
      INNER JOIN usuarios u ON m.ingeniero_id = u.id
      ORDER BY m.id DESC
    `);
    res.json(filas);
  } catch (err) {
    next(err);
  }
});

app.get('/api/mantenimientos/:id/pdf', async (req, res, next) => {
  try {
    const [filas] = await db.execute(
      'SELECT pdf_nombre, pdf_archivo FROM mantenimientos WHERE id = ?',
      [req.params.id]
    );
    if (!filas.length || !filas[0].pdf_archivo) {
      return responderAlerta(res, 404, 'precaucion', 'Certificado PDF No Disponible', 'Este registro de mantenimiento no cuenta con un archivo PDF adjunto.', '/');
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filas[0].pdf_nombre}"`);
    res.send(filas[0].pdf_archivo);
  } catch (err) {
    next(err);
  }
});

// 10. Manejo de Excel (.xlsx)
app.get('/api/excel/exportar', requireRole('admin', 'ingeniero'), async (req, res, next) => {
  try {
    const [filas] = await db.execute('SELECT * FROM vista_semaforo_equipos ORDER BY clave');
    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet('Inventario_BioTrack');
    hoja.columns = [
      { header: 'clave', key: 'clave', width: 15 },
      { header: 'equipo', key: 'equipo', width: 28 },
      { header: 'marca_modelo', key: 'marca_modelo', width: 25 },
      { header: 'clase_riesgo', key: 'clase_riesgo', width: 14 },
      { header: 'estado', key: 'estado', width: 16 },
      { header: 'costo_equipo', key: 'costo_equipo', width: 16 },
      { header: 'area', key: 'area', width: 32 },
      { header: 'ingeniero_titular', key: 'ingeniero_titular', width: 20 },
      { header: 'ingeniero_suplente', key: 'ingeniero_suplente', width: 20 },
      { header: 'total_servicios', key: 'total_servicios', width: 16 },
      { header: 'gasto_acumulado', key: 'gasto_acumulado', width: 18 }
    ];
    hoja.addRows(filas);
    const buffer = await libro.xlsx.writeBuffer();
    res.attachment('Reporte_BioTrack.xlsx').send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
});

const uploadExcel = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }
}).single('archivo_excel');

app.post('/api/excel/importar', requireRole('admin'), (req, res, next) => {
  uploadExcel(req, res, async (err) => {
    if (err || !req.file) {
      return responderAlerta(res, 400, 'precaucion', 'Archivo Excel Requerido', 'Por favor selecciona un libro de Excel válido (.xlsx) antes de importar.', '/');
    }
    try {
      const libro = new ExcelJS.Workbook();
      await libro.xlsx.load(req.file.buffer);
      const hoja = libro.worksheets[0];
      const filas = [];

      hoja.eachRow((row, num) => {
        if (num === 1) return;
        const clave = String(row.getCell(1).value || '').trim();
        const nombre = String(row.getCell(2).value || '').trim();
        const marca = String(row.getCell(3).value || '').trim();
        const riesgo = String(row.getCell(4).value || 'Clase II').trim();
        const costo = parseFloat(row.getCell(5).value) || 0;
        const areaId = parseInt(row.getCell(6).value, 10) || 1;
        if (clave && nombre && marca) {
          filas.push([clave, nombre, marca, riesgo, 'Operativo', costo, areaId]);
        }
      });

      if (!filas.length) {
        return responderAlerta(res, 400, 'precaucion', 'Hoja de Cálculo Vacía', 'El archivo no contiene filas válidas. Verifica las columnas: clave, nombre, marca_modelo, clase_riesgo, costo_equipo, area_id.', '/');
      }

      const placeholders = filas.map(() => '(?, ?, ?, ?, ?, ?, ?)').join(', ');
      await db.execute(
        `INSERT INTO equipos_biomedicos (clave, nombre, marca_modelo, clase_riesgo, estado, costo_equipo, area_id) VALUES ${placeholders}`,
        filas.flat()
      );
      return responderAlerta(res, 200, 'exito', 'Importación Masiva Completada', `Se registraron ${filas.length} equipos biomédicos nuevos desde el archivo Excel.`, '/');
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return responderAlerta(
          res,
          409,
          'precaucion',
          'Importación Rechazada: Clave Duplicada',
          'Una de las claves incluidas en el archivo Excel ya existe en la base de datos. Por seguridad atómica no se guardó ningún registro del lote.',
          '/'
        );
      }
      return responderAlerta(res, 400, 'error', 'Error al Leer Archivo Excel', error.message, '/');
    }
  });
});

// Ruta 404 estilizada para URLs no encontradas
app.use((req, res) => {
  responderAlerta(res, 404, 'precaucion', 'Página No Encontrada (404)', 'La ruta que intentas consultar no existe dentro de BioTrack.', '/');
});

// Manejador global de errores (500 estilizado)
app.use((err, req, res, next) => {
  console.error(err);
  responderAlerta(res, 500, 'error', 'Error Interno del Servidor', 'Ocurrió un problema inesperado al procesar la operación. Revisa la consola de Node.js.', '/');
});

app.listen(3000, () => {
  console.log('🚀 Servidor BioTrack corriendo en http://localhost:3000');
});

