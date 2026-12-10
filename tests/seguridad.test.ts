import './node-test-bootstrap';
import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import * as db from '../src/db';
import {
  anonimo,
  app,
  CLAVE_TEST,
  cookieCruda,
  codigoError,
  crearSesion,
  graphql,
  prepararBase,
  productoPorNombre,
} from './helpers';

const LOGIN = 'mutation Login($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { usuario rol } }';
const YO = 'query Yo { yo { usuario rol } }';
const LOGOUT = 'mutation Logout { logout }';
const PRODUCTOS = 'query Productos($filtro: FiltroProductos) { productos(filtro: $filtro, limit: 100) { id nombre } }';
const REPORTE = 'query Reporte($desde: String, $hasta: String) { reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado } }';
const CREAR_PEDIDO = 'mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id total } }';
const CREAR_RESENA = 'mutation CrearResena($texto: String!, $puntaje: Int!) { crearResena(texto: $texto, puntaje: $puntaje) { id } }';
const USUARIOS = 'query Usuarios { usuarios { id usuario rol } }';
const CAMBIAR_ROL = 'mutation CambiarRol($usuarioId: ID!, $rol: Rol!) { cambiarRol(usuarioId: $usuarioId, rol: $rol) { id rol } }';
const PROBAR_CONEXION = 'mutation ProbarConexion($host: String!) { probarConexion(host: $host) }';

async function guardarUsuario(usuario: string, rol: string): Promise<void> {
  const password = await bcrypt.hash(CLAVE_TEST, 4);
  await db.query(
    `INSERT INTO usuarios (username, password, rol, nombre)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (username)
     DO UPDATE SET password = EXCLUDED.password, rol = EXCLUDED.rol`,
    [usuario, password, rol, 'Usuario de seguridad'],
  );
}

before(async () => {
  await prepararBase();
});

describe('Seguridad GraphQL · Inyección SQL', () => {
  test('el filtro de texto del catálogo no se amplía con SQL', async () => {
    const respuesta = await graphql(anonimo(), PRODUCTOS, {
      filtro: { texto: "' OR '1'='1" },
    });

    assert.equal(codigoError(respuesta), undefined);
    assert.ok(respuesta.body.data.productos.length < 20);
  });

  test('el filtro por origen no se amplía con SQL', async () => {
    const respuesta = await graphql(anonimo(), PRODUCTOS, {
      filtro: { origen: "Colombia' OR '1'='1" },
    });

    assert.equal(codigoError(respuesta), undefined);
    assert.equal(respuesta.body.data.productos.length, 0);
  });

  test('mesaId rechaza un payload SQL porque requiere un entero GraphQL', async () => {
    const respuesta = await graphql(anonimo(), 'query Pedidos($mesaId: Int) { pedidos(mesaId: $mesaId) { id } }', {
      mesaId: "' OR '1'='1",
    });

    assert.ok(respuesta.body.errors);
    assert.equal(respuesta.body.data, undefined);
  });

  test('reportePorOrigen rechaza fechas con payload SQL', async () => {
    const admin = await crearSesion('admin');
    const respuesta = await graphql(admin, REPORTE, {
      desde: "2026-01-01'; DROP TABLE pedidos; --",
    });

    assert.equal(codigoError(respuesta), 'BAD_USER_INPUT');
    assert.equal(respuesta.body.data, undefined);
  });

  test('la aplicación no se conecta con un superusuario de PostgreSQL', async () => {
    const respuesta = await db.query<{ usuario: string }>('SELECT current_user AS usuario');
    assert.notEqual(respuesta.rows[0]?.usuario, 'postgres');
  });
});

describe('Seguridad GraphQL · XSS', () => {
  test('un mensaje de error no devuelve HTML sin escapar', async () => {
    const payload = '<script>alert(1)</script>';
    const respuesta = await graphql(anonimo(), LOGIN, {
      usuario: payload,
      contrasena: 'x',
    });
    const cuerpo = JSON.stringify(respuesta.body.errors ?? []);

    assert.equal(codigoError(respuesta), 'UNAUTHENTICATED');
    assert.ok(!cuerpo.includes(payload));
    assert.ok(!/<script/i.test(cuerpo));
  });

  test('el error de login no refleja HTML sin escapar', async () => {
    const respuesta = await graphql(anonimo(), LOGIN, {
      usuario: '<img src=x onerror=alert(1)>',
      contrasena: 'x',
    });
    const mensaje = respuesta.body.errors?.[0]?.message ?? '';

    assert.equal(codigoError(respuesta), 'UNAUTHENTICATED');
    assert.ok(!/<img/i.test(mensaje));
  });

  test('el cliente web no inserta datos de usuario con innerHTML', () => {
    const archivos = [
      'src/public/js/app.js',
      'src/public/js/admin.js',
      'src/public/js/barra.js',
    ];

    for (const archivo of archivos) {
      const ruta = path.resolve(process.cwd(), archivo);
      if (!fs.existsSync(ruta)) continue;
      const contenido = fs.readFileSync(ruta, 'utf8');
      if (/DOMPurify/i.test(contenido)) continue;
      assert.ok(!/\.innerHTML\s*=/.test(contenido), 'Asignación a innerHTML en ' + archivo);
    }
  });
});

describe('Seguridad GraphQL · CSRF', () => {
  test('el endpoint CSRF se conserva y una mutación autenticada exige sus tokens', async () => {
    const cliente = await crearSesion('cliente');
    const token = await cliente.agente.get('/api/csrf-token');
    assert.equal(token.status, 200);
    assert.equal(typeof token.body.token, 'string');
    const sinToken = await cliente.agente.post('/graphql').send({ query: LOGOUT });
    assert.equal(sinToken.status, 403);

    const conToken = await graphql(cliente, LOGOUT);
    assert.equal(codigoError(conToken), undefined);
    assert.equal(conToken.body.data.logout, true);
  });
});

describe('Seguridad GraphQL · Validación de entrada', () => {
  test('crearPedido rechaza cantidades negativas', async () => {
    const producto = await productoPorNombre('Espresso Pocillo Brasil');
    const respuesta = await graphql(anonimo(), CREAR_PEDIDO, {
      input: { items: [{ productoId: producto.id, cantidad: -1 }] },
    });

    assert.equal(codigoError(respuesta), 'BAD_USER_INPUT');
  });

  test('crearPedido rechaza cantidades que no son enteros', async () => {
    const producto = await productoPorNombre('Espresso Pocillo Brasil');
    const respuesta = await graphql(anonimo(), CREAR_PEDIDO, {
      input: { items: [{ productoId: producto.id, cantidad: 'no-es-numero' }] },
    });

    assert.ok(respuesta.body.errors);
    assert.equal(respuesta.body.data, undefined);
  });

  test('crearResena rechaza texto que supera los 500 caracteres', async () => {
    const cliente = await crearSesion('cliente');
    const respuesta = await graphql(cliente, CREAR_RESENA, {
      texto: 'x'.repeat(501),
      puntaje: 5,
    });

    assert.equal(codigoError(respuesta), 'BAD_USER_INPUT');
  });

  test('la subida HTTP rechaza archivos ejecutables y traversal', async () => {
    const admin = await crearSesion('admin');
    const contenidoBase64 = Buffer.from('<script>alert(1)</script>').toString('base64');
    const respuesta = await admin.agente
      .post('/api/admin/imagenes')
      .set('X-CSRF-Token', admin.token as string)
      .send({ nombre: '../../prueba.html', contenidoBase64, _csrf: admin.token });

    assert.ok(respuesta.status === 400 || respuesta.status === 403);
    assert.ok(!/\.html?($|\?)/i.test(respuesta.body.url || ''));
    assert.ok(!/\.\./.test(respuesta.body.url || ''));
  });
});

describe('Seguridad GraphQL · Autenticación y sesiones', () => {
  test('las contraseñas se guardan con bcrypt', async () => {
    const respuesta = await db.query<{ username: string; password: string }>(
      'SELECT username, password FROM usuarios',
    );
    const enClaro = respuesta.rows.filter((usuario) => !/^\$2[aby]\$\d{2}\$/.test(usuario.password));

    assert.deepEqual(enClaro.map((usuario) => usuario.username), []);
  });

  test('la cookie de sesión conserva HttpOnly, SameSite y Secure por entorno', async () => {
    await guardarUsuario('sec_cookie', 'barista');
    const sesion = anonimo();
    const respuesta = await graphql(sesion, LOGIN, {
      usuario: 'sec_cookie',
      contrasena: CLAVE_TEST,
    });
    const cookie = cookieCruda(respuesta);

    assert.equal(codigoError(respuesta), undefined);
    assert.ok(/HttpOnly/i.test(cookie), `Cookie sin HttpOnly: ${cookie}`);
    assert.ok(/SameSite/i.test(cookie), `Cookie sin SameSite: ${cookie}`);
    if (process.env.NODE_ENV === 'production') {
      assert.ok(/Secure/i.test(cookie), `Cookie sin Secure: ${cookie}`);
    } else {
      const fuente = fs.readFileSync(path.resolve('src/middleware/sesion.ts'), 'utf8');
      assert.ok(/secure\s*:/.test(fuente), 'La configuración de sesión debe definir Secure.');
    }
  });

  test('el identificador de sesión es aleatorio y no predecible', async () => {
    await guardarUsuario('sec_sid', 'barista');
    const ids: string[] = [];

    for (let indice = 0; indice < 3; indice++) {
      const sesion = anonimo();
      const respuesta = await graphql(sesion, LOGIN, {
        usuario: 'sec_sid',
        contrasena: CLAVE_TEST,
      });
      const id = /(?:^|;\s*)sid=([^;]+)/i.exec(cookieCruda(respuesta))?.[1];
      assert.ok(id, 'No se pudo leer la cookie sid.');
      ids.push(id);
    }

    assert.equal(new Set(ids).size, 3);
    for (const id of ids) {
      assert.ok(!/^\d+$/.test(id));
      assert.ok(!/^sesion[-_]?\d+$/i.test(id));
      assert.ok(id.length >= 16);
    }
  });

  test('logout invalida la sesión en el servidor', async () => {
    const barista = await crearSesion('barista');
    const antes = await graphql(barista, YO);
    assert.equal(antes.body.data.yo.usuario, 'graphql_barista');

    const salida = await graphql(barista, LOGOUT);
    assert.equal(codigoError(salida), undefined);
    assert.equal(salida.body.data.logout, true);

    const despues = await barista.agente.post('/graphql').send({ query: YO });
    assert.equal(despues.body.data.yo, null);
  });

  test('un cliente no puede consultar usuarios ni mutaciones administrativas', async () => {
    const cliente = await crearSesion('cliente');
    const usuarios = await graphql(cliente, USUARIOS);
    const conexion = await graphql(cliente, PROBAR_CONEXION, { host: '127.0.0.1' });

    assert.equal(codigoError(usuarios), 'FORBIDDEN');
    assert.equal(codigoError(conexion), 'FORBIDDEN');
  });

  test('un usuario no puede asignarse el rol admin', async () => {
    const cliente = await crearSesion('cliente');
    const filas = await db.query<{ id: number }>(
      'SELECT id FROM usuarios WHERE username = $1',
      ['graphql_cliente'],
    );
    const usuarioId = String(filas.rows[0]?.id);
    const respuesta = await graphql(cliente, CAMBIAR_ROL, {
      usuarioId,
      rol: 'ADMIN',
    });

    assert.equal(codigoError(respuesta), 'FORBIDDEN');
    const rol = await db.query<{ rol: string }>(
      'SELECT rol FROM usuarios WHERE username = $1',
      ['graphql_cliente'],
    );
    assert.equal(rol.rows[0]?.rol, 'cliente');
  });
});

describe('Seguridad GraphQL · Inyección de comandos', () => {
  test('probarConexion rechaza un comando inyectado', async () => {
    const admin = await crearSesion('admin');
    const marcador = 'INYECCION_DETECTADA';
    const respuesta = await graphql(admin, PROBAR_CONEXION, {
      host: `127.0.0.1; echo ${marcador}`,
    });

    assert.equal(codigoError(respuesta), 'BAD_USER_INPUT');
    assert.ok(!JSON.stringify(respuesta.body.errors).includes(marcador));
  });

  test('probarConexion rechaza un segundo comando encadenado', async () => {
    const admin = await crearSesion('admin');
    const respuesta = await graphql(admin, PROBAR_CONEXION, {
      host: '127.0.0.1 && id',
    });

    assert.equal(codigoError(respuesta), 'BAD_USER_INPUT');
    assert.ok(!JSON.stringify(respuesta.body.errors).includes('uid='));
  });
});

describe('Seguridad GraphQL · Configuración y exposición', () => {
  test('no existe una query de diagnóstico ni se exponen secretos', async () => {
    const respuesta = await graphql(anonimo(), 'query Diagnostico { diagnostico }');
    const cuerpo = JSON.stringify(respuesta.body);

    assert.ok(respuesta.body.errors);
    assert.ok(!/DB_PASSWORD|postgres|"password"\s*:/i.test(cuerpo));
  });

  test('los errores GraphQL no exponen stack traces', async () => {
    const admin = await crearSesion('admin');
    const respuesta = await graphql(admin, REPORTE, { desde: 'no-es-fecha' });
    const cuerpo = JSON.stringify(respuesta.body);

    assert.equal(codigoError(respuesta), 'BAD_USER_INPUT');
    assert.ok(!/"stack"|\bat\s+\S+:\d+:\d+/.test(cuerpo));
  });

  test('el sitio web conserva las cabeceras de seguridad', async () => {
    const respuesta = await request(app).get('/');
    const headers = respuesta.headers;

    assert.ok(headers['content-security-policy']);
    assert.ok(/nosniff/i.test(headers['x-content-type-options'] || ''));
    assert.ok(headers['x-frame-options'] || /frame-ancestors/i.test(headers['content-security-policy'] || ''));
    assert.ok(headers['referrer-policy']);
  });
});
