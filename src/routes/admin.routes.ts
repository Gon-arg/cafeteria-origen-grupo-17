import express from 'express';
import { spawn } from 'child_process';

import * as catalogo from '../services/catalogo.service';
import * as usuarios from '../services/usuarios.service';
import { requiereSesion, requiereRol } from '../middleware/auth';
import type { Usuario } from '../tipos';

const router = express.Router();

/**
 * Rutas del panel de administración.
 *
 * SEGURIDAD:
 *  - Se exige una sesión válida mediante requiereSesion.
 *  - Se exige el rol admin mediante requiereRol('admin').
 *  - Los usuarios con rol cliente no pueden acceder a las operaciones
 *    administrativas ni modificar roles.
 */
router.use(requiereSesion, requiereRol('admin'));

/** GET /api/admin/usuarios */
router.get('/usuarios', async (req, res, next) => {
  try {
    res.json({ usuarios: await usuarios.listar() });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/usuarios/:id
 *
 * SEGURIDAD:
 *  - Solamente un administrador puede modificar usuarios y sus roles.
 *  - Se verifica explícitamente el rol antes de aceptar los cambios.
 *  - Los usuarios clientes no pueden autoasignarse privilegios.
 */
router.put('/usuarios/:id', async (req, res, next) => {
  try {
    if (!req.usuario || req.usuario.rol !== 'admin') {
      return res.status(403).json({
        error: 'No tenés permisos para modificar usuarios.',
      });
    }

    const { username, nombre, rol, password } = req.body || {};
    const cambios: Partial<Usuario> = {};

    if (username !== undefined) cambios.username = username;
    if (nombre !== undefined) cambios.nombre = nombre;
    if (rol !== undefined) cambios.rol = rol;
    if (password !== undefined) cambios.password = password;

    const usuario = await usuarios.actualizar(req.params.id, cambios);

    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    res.json(usuario);
  } catch (err) {
    next(err);
  }
});

/** POST /api/admin/productos — alta de producto. */
router.post('/productos', async (req, res, next) => {
  try {
    const producto = await catalogo.crear(req.body || {});
    res.status(201).json(producto);
  } catch (err) {
    // El nombre del producto es único en la base.
    if ((err as { code?: string }).code === '23505') {
      return res.status(409).json({ error: 'Ya existe un producto con ese nombre.' });
    }

    next(err);
  }
});

/** PUT /api/admin/productos/:id */
router.put('/productos/:id', async (req, res, next) => {
  try {
    const producto = await catalogo.actualizar(req.params.id, req.body || {});

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    res.json(producto);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/productos/:id
 *
 * Las operaciones mutadoras también deberán validar el token anti-CSRF.
 */
router.delete('/productos/:id', async (req, res, next) => {
  try {
    const producto = await catalogo.eliminar(req.params.id);

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    res.json(producto);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/cambiar-contrasena
 *
 * La operación requiere rol administrador.
 * La validación CSRF se incorpora mediante el middleware correspondiente.
 */
router.post('/cambiar-contrasena', async (req, res, next) => {
  try {
    const { nueva } = req.body || {};

    if (!nueva) {
      return res.status(400).json({ error: 'Falta la contraseña nueva.' });
    }

    const usuario = await usuarios.cambiarPassword(req.usuario!.id, nueva);

    res.json({ mensaje: 'Contraseña actualizada.', usuario });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/probar-conexion
 *
 * SEGURIDAD (inyección de comandos):
 *  - Lista blanca: solo se puede consultar a servidores conocidos.
 *  - El host se valida además con una regex estricta: solo letras, números,
 *    puntos y guiones, sin espacios ni metacaracteres de shell (; | & $ ` etc.).
 *  - No puede empezar con "-" (evita que se interprete como opción de ping).
 *  - Se usa spawn() con argumentos separados y shell:false: el host viaja como
 *    un único argumento y nunca pasa por un intérprete de comandos.
 */
const HOST_VALIDO = /^[a-zA-Z0-9]([a-zA-Z0-9.-]{0,251}[a-zA-Z0-9])?$/;

// Lista blanca: solo se puede hacer ping a estos destinos conocidos.
const HOSTS_PERMITIDOS = [
  'localhost',
  '127.0.0.1',
  'google.com',
  'cloudflare.com',
  '1.1.1.1',
  '8.8.8.8',
];

router.post('/probar-conexion', (req, res) => {
  const { host } = req.body || {};

  if (typeof host !== 'string' || !HOST_VALIDO.test(host)) {
    return res.status(400).json({ error: 'Host inválido.' });
  }

  if (!HOSTS_PERMITIDOS.includes(host.toLowerCase())) {
    return res.status(400).json({ error: 'Host no permitido.' });
  }

  const proceso = spawn('ping', ['-c', '3', host], {
    shell: false,
    timeout: 15000,
  });

  let salida = '';
  let errores = '';
  let respondido = false;

  const responder = (cuerpo: object) => {
    if (respondido) return;
    respondido = true;
    res.json(cuerpo);
  };

  proceso.stdout.on('data', (d) => { salida += d.toString(); });
  proceso.stderr.on('data', (d) => { errores += d.toString(); });

  proceso.on('error', () => {
    responder({
      comando: `ping -c 3 ${host}`,
      salida,
      error: 'No se pudo ejecutar la prueba de conexión.',
    });
  });

  proceso.on('close', (codigo) => {
    responder({
      comando: `ping -c 3 ${host}`,
      salida,
      error: errores || (codigo !== 0 ? 'El host no respondió.' : null),
    });
  });
});


export default router;