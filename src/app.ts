import path from 'path';
import { readFileSync } from 'node:fs';
import express from 'express';
import helmet from 'helmet';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express4';
import { extensionEntornoTest } from './graphql/entorno-test';

import config from './config';
import { rutaNoEncontrada, manejadorErrores } from './middleware/errores';
import { obtenerSesion } from './middleware/sesion';
import { obtenerTokenCsrf, protegerContraCsrf } from './middleware/csrf';
import { requiereSesion, requiereRol } from './middleware/auth';

import { adminResolvers } from './graphql/admin.resolvers';
import { catalogoResolvers } from './graphql/catalogo.resolvers';
import { pedidosResolvers } from './graphql/pedidos.resolvers';
import { sesionResolvers } from './graphql/sesion.resolvers';
import { crearContexto } from './graphql/contexto';
import { formatearError, opcionesSeguridadApollo } from './graphql/seguridad';
import { MAXIMO_ALIAS, limitarAlias } from './graphql/limitador-alias';
import { resenasResolvers } from './graphql/resenas.resolvers';
import {
  MAXIMA_PROFUNDIDAD,
  limitarProfundidad,
} from './graphql/limitador-profundidad';

import { pluginCosto } from './graphql/costo';

import authRoutes from './routes/auth.routes';
import productosRoutes from './routes/productos.routes';
import pedidosRoutes from './routes/pedidos.routes';
import reportesRoutes from './routes/reportes.routes';
import comentariosRoutes from './routes/comentarios.routes';
import adminRoutes from './routes/admin.routes';
import imagenesRoutes from './routes/imagenes.routes';
import debugRoutes from './routes/debug.routes';

const app = express();

// --- GRAPHQL ---------------------------------------------------------------

const typeDefs = readFileSync(
  path.join(__dirname, 'graphql', 'schema.graphql'),
  'utf8',
);

const extensionTest = extensionEntornoTest(process.env.NODE_ENV);

const apolloServer = new ApolloServer({
  typeDefs: extensionTest ? [typeDefs, extensionTest.typeDefs] : typeDefs,
  resolvers: {
    ...catalogoResolvers,
    ...pedidosResolvers,
    Query: {
      ...catalogoResolvers.Query,
      ...pedidosResolvers.Query,
      ...sesionResolvers.Query,
      ...resenasResolvers.Query,
      ...adminResolvers.Query,
    },
    Mutation: {
      ...pedidosResolvers.Mutation,
      ...sesionResolvers.Mutation,
      ...resenasResolvers.Mutation,
      ...adminResolvers.Mutation,
      ...extensionTest?.resolvers.Mutation,
    },
  },
  formatError: formatearError,
  ...opcionesSeguridadApollo(process.env.NODE_ENV),
  validationRules: [
    limitarAlias(MAXIMO_ALIAS),
    limitarProfundidad(MAXIMA_PROFUNDIDAD),
  ],
  // Falla 28: límite de costo por operación.
  plugins: [pluginCosto()],
});

const graphqlMiddleware = apolloServer.start().then(() =>
  expressMiddleware(apolloServer, {
    context: async ({ req, res }) => crearContexto(req, res),
  }),
);

/**
 * Cabeceras de seguridad (helmet) y Content Security Policy.
 *
 * SEGURIDAD:
 *  - script-src 'self': solo se ejecutan scripts servidos por este mismo sitio.
 *  - object-src 'none': sin plugins.
 *  - frame-ancestors 'none': evita clickjacking.
 *  - base-uri y form-action 'self': restringen formularios y URLs base.
 */
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
  }),
);

/**
 * Configuración de la aplicación.
 *
 * El parser de /graphql va primero y limita el body a 100 KB (falla 32).
 * El resto de la aplicación conserva el límite de 1 MB.
 */
app.use('/graphql', express.json({ limit: '100kb' }));
app.use('/api/admin/imagenes', express.json({ limit: '3mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Archivos subidos por el panel de administración.
app.use(
  '/uploads',
  express.static(config.uploadsDir, {
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; img-src 'self'; style-src 'none'; sandbox",
      );
    },
  }),
);

// Sitio web estático.
app.use(express.static(path.join(__dirname, 'public')));

// --- API --------------------------------------------------------------------

app.get('/api/salud', (req, res) => {
  res.json({
    ok: true,
    servicio: 'cafeteria-origen',
    hora: new Date().toISOString(),
  });
});

/**
 * Entrega el token CSRF asociado a la sesión autenticada.
 */
app.get('/api/csrf-token', (req, res) => {
  const sesion = obtenerSesion(req);

  if (!sesion) {
    res.status(401).json({ error: 'Necesitás iniciar sesión.' });
    return;
  }

  const token = obtenerTokenCsrf(req, res);

  if (!token) {
    res.status(401).json({ error: 'Necesitás iniciar sesión.' });
    return;
  }

  res.json({ csrfToken: token, token });
});

// Protección de las peticiones que modifican información.
app.use(protegerContraCsrf);
app.use('/api/admin/imagenes', imagenesRoutes);

// Endpoint GraphQL.
app.use('/graphql', async (req, res, next) => {
  try {
    const middleware = await graphqlMiddleware;
    middleware(req, res, next);
  } catch (error) {
    next(error);
  }
});

// Registro de rutas REST existentes.
app.use('/api/auth', authRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/comentarios', comentariosRoutes);
app.use('/api/admin', adminRoutes);

// Diagnóstico: solo para administradores con sesión válida.
app.use('/api/_diagnostico', requiereSesion, requiereRol('admin'), debugRoutes);

app.use('/api', rutaNoEncontrada);

app.use(manejadorErrores);

export default app;