/**
 * =============================================================================
 * CHECKLIST DE SEGURIDAD EN CÓDIGO WEB — Cafetería Origen (versión GraphQL)
 * =============================================================================
 *
 * Recorre el código del proyecto y evalúa, punto por punto, los ítems de las
 * planillas de seguridad (OWASP Top 10) y las fallas propias de GraphQL.
 *
 *   npm run check:security
 *
 * Salida:
 *   ✔ PASA   el control está cubierto
 *   ✘ FALLA  el control se está violando
 *   ○ AVISO  control recomendado (no afecta la aprobación)
 *
 * El código de salida del proceso es 1 si falla algún control crítico.
 *
 * NOTA: este script NO explota nada. Sólo analiza el código estáticamente.
 * =============================================================================
 */

import fs from 'fs';
import path from 'path';

const RAIZ = path.join(__dirname, '..');

/** Un ítem de la planilla de seguridad. */
interface Control {
  id: string;
  categoria: string;
  titulo: string;
  detalle: string;
  /** 'ausente': el patrón NO debe aparecer · 'presente': el patrón debe aparecer. */
  tipo: 'ausente' | 'presente';
  /** Archivos o carpetas (relativos a la raíz del proyecto) a revisar. */
  archivos: string[];
  patron: RegExp;
  /** Si el archivo coincide con esta expresión, se saltea. */
  excepcion?: RegExp;
  critico: boolean;
}

interface Hallazgo {
  archivo: string;
  linea: number;
  frase: string;
}

interface Resultado {
  ok: boolean;
  resumen: string;
  ejemplos: string[];
}

/* ============================== utilidades ============================== */

/**
 * Enmascara los comentarios (los reemplaza por espacios) sin alterar la
 * longitud del texto, para que las líneas reportadas sean las reales y la
 * documentación no se confunda con código ejecutable.
 */
function enmascararComentarios(texto: string): string {
  let salida = texto.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  salida = salida.replace(/(?<![:'"\w\/])\/\/[^\n]*/g, (m) => m.replace(/[^\n]/g, ' '));
  return salida;
}

/** Devuelve la lista de archivos de una ruta (archivo o carpeta). */
function listarArchivos(rel: string): string[] {
  const absoluto = path.join(RAIZ, rel);
  if (!fs.existsSync(absoluto)) return [];
  if (fs.statSync(absoluto).isFile()) return [absoluto];

  const salida: string[] = [];
  (function recorrer(dir: string) {
    for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
      const completo = path.join(dir, entrada.name);
      if (entrada.isDirectory()) {
        if (entrada.name === 'node_modules') continue;
        recorrer(completo);
      } else if (/\.(ts|js|html|sql|yml|yaml|graphql)$/.test(entrada.name)) {
        // generated.ts lo produce el codegen: no es código escrito a mano.
        if (entrada.name === 'generated.ts') continue;
        salida.push(completo);
      }
    }
  })(absoluto);
  return salida;
}

/** Busca un patrón en un archivo y devuelve el primer hallazgo. */
function buscarEnArchivo(rutaAbsoluta: string, patron: RegExp): Hallazgo | null {
  const texto = enmascararComentarios(fs.readFileSync(rutaAbsoluta, 'utf8'));
  const m = patron.exec(texto);
  if (!m) return null;
  const linea = texto.slice(0, m.index).split(/\r?\n/).length;
  return {
    archivo: path.relative(RAIZ, rutaAbsoluta),
    linea,
    frase: m[0].replace(/\s+/g, ' ').trim().slice(0, 90),
  };
}

/* ============================== controles ============================== */

const CONTROLES: Control[] = [
  // -------------------------------------------------------------------------
  // 1. INYECCIÓN SQL
  // -------------------------------------------------------------------------
  {
    id: 'SQLI-01',
    categoria: 'Inyección SQL',
    titulo: 'Ninguna consulta SQL interpola la entrada del usuario',
    detalle:
      'No debe aparecer SQL con ${...} dentro. Usar consultas parametrizadas ($1, $2, ...). ' +
      'Excepciones: listas de columnas armadas con .join() desde una lista blanca y el fragmento ${where}, ' +
      'que se arma con condiciones fijas y marcadores posicionales.',
    tipo: 'ausente',
    archivos: ['src/services', 'src/graphql', 'src/routes'],
    patron:
      /`[^`]*(?:\bSELECT|\bINSERT|\bUPDATE|\bDELETE|\bFROM|\bWHERE|\bVALUES|\bSET|\bAND|\bOR|\bLIKE|\bORDER BY|\bGROUP BY|\bLIMIT)[^`]*?(?<!\$)\$\{(?![^}]*\.join\()(?!where\})/i,
    critico: true,
  },
  {
    id: 'SQLI-02',
    categoria: 'Inyección SQL',
    titulo: 'La capa de servicios y los resolvers usan consultas parametrizadas',
    detalle: 'Deben existir consultas con marcadores posicionales ($1, $2, ...).',
    tipo: 'presente',
    archivos: ['src/services', 'src/graphql'],
    patron: /\$\d/,
    critico: true,
  },
  {
    id: 'SQLI-03',
    categoria: 'Inyección SQL',
    titulo: 'La base de datos no acepta conexiones sin contraseña',
    detalle:
      'En docker-compose.yml no debe estar POSTGRES_HOST_AUTH_METHOD: trust (acepta cualquier conexión sin clave).',
    tipo: 'ausente',
    archivos: ['docker-compose.yml'],
    patron: /POSTGRES_HOST_AUTH_METHOD\s*:\s*trust/i,
    critico: true,
  },
  {
    id: 'SQLI-04',
    categoria: 'Inyección SQL',
    titulo: 'El puerto de la base de datos no está publicado al host',
    detalle:
      'La base sólo debe ser accesible desde la red interna de Docker. No publicar su puerto en "ports".',
    tipo: 'ausente',
    archivos: ['docker-compose.yml'],
    patron: /["']?\d{2,5}:5432["']?/,
    critico: true,
  },
  {
    id: 'SQLI-05',
    categoria: 'Inyección SQL',
    titulo: 'La aplicación no se conecta con el superusuario',
    detalle:
      'DB_USER no debe ser "postgres". Usar el usuario de aplicación con permisos reducidos (origen_app).',
    tipo: 'ausente',
    archivos: ['docker-compose.yml', 'src/config.ts'],
    patron: /DB_USER\s*[:=]\s*["']?postgres\b/i,
    critico: true,
  },

  // -------------------------------------------------------------------------
  // 2. CROSS-SITE SCRIPTING (XSS)
  // -------------------------------------------------------------------------
  {
    id: 'XSS-01',
    categoria: 'XSS',
    titulo: 'El cliente no inyecta datos con innerHTML',
    detalle:
      'Usar textContent / document.createElement en lugar de innerHTML. Si se usa una librería sanitizadora (DOMPurify), el innerHTML se acepta.',
    tipo: 'ausente',
    archivos: ['src/public/js'],
    patron: /\binnerHTML\b/,
    excepcion: /DOMPurify/i,
    critico: true,
  },
  {
    id: 'XSS-02',
    categoria: 'XSS',
    titulo: 'Los mensajes de error no reflejan la entrada del usuario',
    detalle:
      'Un mensaje de error que incluye lo que mandó el cliente es un vector de XSS reflejado. Usar mensajes genéricos.',
    tipo: 'ausente',
    archivos: ['src/routes', 'src/middleware', 'src/graphql'],
    patron: /error\s*:\s*`[^`]*\$\{|new GraphQLError\(\s*`[^`]*\$\{/,
    critico: true,
  },
  {
    id: 'XSS-03',
    categoria: 'XSS',
    titulo: 'Hay una Content Security Policy configurada',
    detalle:
      'Configurar helmet con contentSecurityPolicy (script-src, object-src "none", etc.) como capa extra frente al XSS.',
    tipo: 'presente',
    archivos: ['src/app.ts'],
    patron: /contentSecurityPolicy/i,
    critico: true,
  },
  {
    id: 'XSS-04',
    categoria: 'XSS',
    titulo: 'El contenido enviado por el usuario se acota en el servidor',
    detalle:
      'El texto de las reseñas debe tener límite de longitud y control de formato antes de guardarlo.',
    tipo: 'presente',
    archivos: [
      'src/graphql/resenas.resolvers.ts',
      'src/services/comentarios.service.ts',
      'src/routes/comentarios.routes.ts',
    ],
    patron: /longitud|maxlength|\.length|\.max\s*\(|trim\s*\(|sanitiz|escap/i,
    critico: false,
  },

  // -------------------------------------------------------------------------
  // 3. CSRF
  // -------------------------------------------------------------------------
  {
    id: 'CSRF-01',
    categoria: 'CSRF',
    titulo: 'Existe un token anti-CSRF',
    detalle:
      'Generar un token aleatorio por sesión, incluirlo en las peticiones y validarlo en el servidor (cabecera X-CSRF-Token y campo _csrf).',
    tipo: 'presente',
    archivos: ['src/middleware', 'src/app.ts'],
    patron: /csrf/i,
    critico: true,
  },
  {
    id: 'CSRF-02',
    categoria: 'CSRF',
    titulo: 'La cookie de sesión usa SameSite',
    detalle: 'Configurar sameSite: "lax" (o "strict") en la cookie de sesión.',
    tipo: 'presente',
    archivos: ['src/middleware/sesion.ts', 'src/app.ts'],
    patron: /sameSite/i,
    critico: true,
  },
  {
    id: 'CSRF-03',
    categoria: 'CSRF',
    titulo: 'Se verifica el origen de las peticiones que cambian estado',
    detalle:
      'Comprobar la cabecera Origin o Referer de las peticiones POST/PUT/PATCH/DELETE.',
    tipo: 'presente',
    archivos: ['src/middleware', 'src/app.ts'],
    patron: /['"]origin['"]|headers\.origin|referer/i,
    critico: false,
  },
  {
    id: 'CSRF-04',
    categoria: 'CSRF',
    titulo: 'Apollo tiene csrfPrevention activado',
    detalle:
      'En opcionesSeguridadApollo debe estar csrfPrevention: true: rechaza text/plain y formularios sin cabecera de preflight.',
    tipo: 'presente',
    archivos: ['src/graphql/seguridad.ts'],
    patron: /csrfPrevention\s*:\s*true/,
    critico: true,
  },

  // -------------------------------------------------------------------------
  // 4. VALIDACIÓN DE ENTRADA
  // -------------------------------------------------------------------------
  {
    id: 'VAL-01',
    categoria: 'Validación de entrada',
    titulo: 'Los ids recibidos se validan como enteros',
    detalle:
      'Convertir y validar los ids (Number / parseInt + Number.isInteger, o regex en Zod) antes de usarlos.',
    tipo: 'presente',
    archivos: ['src/graphql', 'src/validacion.ts'],
    patron: /Number\.isInteger|Number\.isSafeInteger|parseInt|Number\s*\(|\.regex\s*\(/,
    critico: true,
  },
  {
    id: 'VAL-02',
    categoria: 'Validación de entrada',
    titulo: 'Se validan tipo, longitud y rango de las entradas',
    detalle:
      'La validación tiene que estar en el servidor (no sólo en el HTML). Se usa Zod en los resolvers de mutación.',
    tipo: 'presente',
    archivos: ['src/graphql', 'src/validacion.ts'],
    patron: /from\s+['"]zod['"]|validac|validar|sanitiz/i,
    critico: true,
  },
  {
    id: 'VAL-03',
    categoria: 'Validación de entrada',
    titulo: 'Se usan listas blancas de valores permitidos',
    detalle:
      'Definir exactamente qué valores se aceptan (tipo de café, origen, estado del pedido, rol) en lugar de rechazar los prohibidos.',
    tipo: 'presente',
    archivos: ['src/graphql', 'src/services'],
    patron: /z\.enum\s*\(|whitelist|lista blanca|permitidos|valoresValidos|ALLOWED|ENUM|ESTADOS_DB|ROLES_DB/i,
    critico: true,
  },
  {
    id: 'VAL-04',
    categoria: 'Validación de entrada',
    titulo: 'La carga de archivos valida la extensión',
    detalle:
      'La subida de imágenes sigue por REST (POST /api/admin/imagenes). Validar la extensión contra una lista blanca y el tipo MIME real.',
    tipo: 'presente',
    archivos: ['src/routes'],
    patron: /extname|mime|extension|extensiones/i,
    critico: true,
  },
  {
    id: 'VAL-05',
    categoria: 'Validación de entrada',
    titulo: 'La carga de archivos limita el tamaño',
    detalle: 'Verificar el tamaño del archivo antes de escribirlo en disco.',
    tipo: 'presente',
    archivos: ['src/routes'],
    patron: /statSync|\.size\s*[<>=]|\.length\s*[<>]|MAX_SIZE|TAMANO_MAX|SIZE_MAX|LIMITE_SIZE/i,
    critico: true,
  },
  {
    id: 'VAL-06',
    categoria: 'Validación de entrada',
    titulo: 'No se filtran stack traces al cliente',
    detalle:
      'El manejador de errores debe responder con un mensaje genérico y dejar el detalle real en el log del servidor.',
    tipo: 'ausente',
    archivos: ['src/middleware/errores.ts', 'src/app.ts', 'src/graphql/seguridad.ts'],
    patron: /stack\s*:\s*(err|error)\.stack/,
    critico: true,
  },

  // -------------------------------------------------------------------------
  // 5. AUTENTICACIÓN Y GESTIÓN DE SESIONES
  // -------------------------------------------------------------------------
  {
    id: 'AUTH-01',
    categoria: 'Autenticación y sesiones',
    titulo: 'Las contraseñas se hashean con bcrypt y salt',
    detalle: 'Usar bcryptjs para hashear y comparar contraseñas. Nunca guardar el texto plano.',
    tipo: 'presente',
    archivos: ['src'],
    patron: /from\s+['"]bcryptjs['"]|require\(['"]bcryptjs['"]\)|bcrypt\./,
    critico: true,
  },
  {
    id: 'AUTH-02',
    categoria: 'Autenticación y sesiones',
    titulo: 'La carga inicial de usuarios hashea las contraseñas',
    detalle:
      'Los usuarios de ejemplo deben guardarse con la contraseña hasheada (bcrypt.hash) y no en texto plano.',
    tipo: 'presente',
    archivos: ['src/inicializar.ts'],
    patron: /bcrypt\.hash|hashSync|hashPassword/i,
    critico: true,
  },
  {
    id: 'AUTH-03',
    categoria: 'Autenticación y sesiones',
    titulo: 'El login compara la contraseña con bcrypt',
    detalle: 'Usar bcrypt.compare(contraseñaIngresada, hashGuardado).',
    tipo: 'presente',
    archivos: ['src/services/usuarios.service.ts'],
    patron: /compare\s*\(/,
    critico: true,
  },
  {
    id: 'AUTH-04',
    categoria: 'Autenticación y sesiones',
    titulo: 'Hay protección contra fuerza bruta',
    detalle:
      'Limitar los intentos de login por intento (no por petición HTTP): el resolver de login usa el limitador de intentos.',
    tipo: 'presente',
    archivos: ['src/graphql/sesion.resolvers.ts', 'src/graphql/limitador-login.ts'],
    patron: /crearLimitadorIntentos|limitadorLogin|registrarFallo/,
    critico: true,
  },
  {
    id: 'AUTH-05',
    categoria: 'Autenticación y sesiones',
    titulo: 'La cookie de sesión es HttpOnly',
    detalle: 'res.cookie("sid", id, { httpOnly: true, secure: true, sameSite: "lax", ... }).',
    tipo: 'presente',
    archivos: ['src/middleware/sesion.ts'],
    patron: /httpOnly/i,
    critico: true,
  },
  {
    id: 'AUTH-06',
    categoria: 'Autenticación y sesiones',
    titulo: 'La cookie de sesión es Secure y SameSite',
    detalle:
      'Agregar secure y sameSite a la configuración de la cookie. Secure puede activarse por entorno (secure: process.env.NODE_ENV === "production").',
    tipo: 'presente',
    archivos: ['src/middleware/sesion.ts'],
    patron: /secure\s*:/i,
    critico: true,
  },
  {
    id: 'AUTH-07',
    categoria: 'Autenticación y sesiones',
    titulo: 'El identificador de sesión no es un contador',
    detalle:
      'Un id incremental (sesion_1, sesion_2...) se adivina al instante. Usar crypto.randomUUID() o crypto.randomBytes().',
    tipo: 'ausente',
    archivos: ['src/middleware/sesion.ts'],
    patron: /sesion_\$\{|contadorSesiones|session_\$\{/,
    critico: true,
  },
  {
    id: 'AUTH-08',
    categoria: 'Autenticación y sesiones',
    titulo: 'El identificador de sesión es aleatorio',
    detalle: 'Generar el id con crypto.randomUUID() o crypto.randomBytes().',
    tipo: 'presente',
    archivos: ['src/middleware/sesion.ts'],
    patron: /randomUUID|randomBytes/i,
    critico: true,
  },
  {
    id: 'AUTH-09',
    categoria: 'Autenticación y sesiones',
    titulo: 'Las sesiones tienen fecha de vencimiento',
    detalle: 'No dejar la expiración en null: definir un TTL (por inactividad y absoluto).',
    tipo: 'ausente',
    archivos: ['src/middleware/sesion.ts'],
    patron: /expiraEn\s*[:=]\s*null/i,
    critico: true,
  },
  {
    id: 'AUTH-10',
    categoria: 'Autenticación y sesiones',
    titulo: 'La expiración de la sesión está calculada',
    detalle: 'Calcular el vencimiento (Date.now() + TTL) y rechazar las sesiones vencidas.',
    tipo: 'presente',
    archivos: ['src/middleware/sesion.ts'],
    patron: /Date\.now\(\)\s*\+|TTL|TIEMPO_SESION|MAX_VIDA|maxAge/i,
    critico: true,
  },
  {
    id: 'AUTH-11',
    categoria: 'Autenticación y sesiones',
    titulo: 'El logout invalida la sesión en el servidor',
    detalle:
      'Al cerrar sesión hay que borrar la sesión del almacén del servidor, no sólo la cookie del navegador.',
    tipo: 'presente',
    archivos: ['src/graphql/sesion.resolvers.ts'],
    patron: /destruirSesion\s*\(|borrarSesion\s*\(|eliminarSesion\s*\(|sesiones\.delete\s*\(/,
    critico: true,
  },
  {
    id: 'AUTH-12',
    categoria: 'Autenticación y sesiones',
    titulo: 'Los mensajes de login son genéricos',
    detalle:
      'No distinguir entre "usuario inexistente" y "contraseña incorrecta": responder siempre lo mismo.',
    tipo: 'ausente',
    archivos: ['src/graphql/sesion.resolvers.ts', 'src/routes/auth.routes.ts'],
    patron: /no existe en el sistema|La contraseña es incorrecta|contraseña incorrecta\.?['"`]\s*,/i,
    critico: true,
  },
  {
    id: 'AUTH-13',
    categoria: 'Autenticación y sesiones',
    titulo: 'No hay credenciales triviales de fábrica',
    detalle:
      'Las cuentas de ejemplo no deberían usar contraseñas triviales (admin/admin, cliente/cliente...) ni quedar activadas por defecto en producción.',
    tipo: 'ausente',
    archivos: ['src/inicializar.ts', 'src/config.ts'],
    patron: /password\s*:\s*['"](admin|cliente|barista|mozo|password|123456)['"]/i,
    critico: false,
  },
  {
    id: 'AUTH-14',
    categoria: 'Autenticación y sesiones',
    titulo: 'Las operaciones de administración exigen el rol ADMIN',
    detalle:
      'Cada resolver de administración (usuarios, cambiarRol, reportePorOrigen, probarConexion) debe llamar a exigirRol(contexto, "admin").',
    tipo: 'presente',
    archivos: ['src/graphql/admin.resolvers.ts'],
    patron: /exigirRol\s*\(\s*\w+\s*,\s*['"]admin['"]/,
    critico: true,
  },
  {
    id: 'AUTH-15',
    categoria: 'Autenticación y sesiones',
    titulo: 'Un usuario no puede cambiarse su propio rol',
    detalle:
      'cambiarRol debe comparar el id del objetivo con el del admin que lo pide y rechazarlo con FORBIDDEN.',
    tipo: 'presente',
    archivos: ['src/graphql/admin.resolvers.ts'],
    patron: /objetivoId\s*===|propio rol|admin\.id/i,
    critico: false,
  },

  // -------------------------------------------------------------------------
  // 6. INYECCIÓN DE COMANDOS
  // -------------------------------------------------------------------------
  {
    id: 'CMD-01',
    categoria: 'Inyección de comandos',
    titulo: 'No se ejecutan comandos con la entrada del usuario',
    detalle:
      'No usar child_process.exec() con datos del usuario: usar spawn() con argumentos separados y shell: false.',
    tipo: 'ausente',
    archivos: ['src'],
    patron: /\bexec\s*\(|shell\s*:\s*true/,
    critico: true,
  },
  {
    id: 'CMD-02',
    categoria: 'Inyección de comandos',
    titulo: 'El comando se ejecuta sin shell y con argumentos separados',
    detalle: 'Usar spawn("ping", ["-c", "3", host], { shell: false }) o execFile.',
    tipo: 'presente',
    archivos: ['src/services', 'src/graphql'],
    patron: /spawn\s*\(|execFile\s*\(/,
    critico: true,
  },
  {
    id: 'CMD-03',
    categoria: 'Inyección de comandos',
    titulo: 'El host se valida contra una lista blanca',
    detalle: 'Sólo se permite consultar a los hosts conocidos: el resto se rechaza.',
    tipo: 'presente',
    archivos: ['src/services', 'src/graphql'],
    patron: /whitelist|lista blanca|permitidos|HOSTS|validos/i,
    critico: true,
  },

  // -------------------------------------------------------------------------
  // 7. CONFIGURACIÓN Y EXPOSICIÓN DE INFORMACIÓN
  // -------------------------------------------------------------------------
  {
    id: 'CFG-01',
    categoria: 'Configuración',
    titulo: 'Se usan cabeceras de seguridad (helmet)',
    detalle: 'app.use(helmet({ contentSecurityPolicy: {...} })).',
    tipo: 'presente',
    archivos: ['src/app.ts'],
    patron: /helmet/i,
    critico: true,
  },
  {
    id: 'CFG-02',
    categoria: 'Configuración',
    titulo: 'No hay secretos escritos en el código',
    detalle:
      'El secreto de sesión y la contraseña de la base deben venir de process.env, sin valores por defecto escritos a mano.',
    tipo: 'ausente',
    archivos: ['src/config.ts'],
    patron: /sessionSecret\s*:\s*['"]|\|\|\s*['"](postgres|origen123)['"]/,
    critico: true,
  },
  {
    id: 'CFG-03',
    categoria: 'Configuración',
    titulo: 'No existe ninguna query de diagnóstico en el esquema',
    detalle:
      'El esquema GraphQL no puede tener queries como _health o de diagnóstico (fallas 21-22).',
    tipo: 'ausente',
    archivos: ['src/graphql/schema.graphql'],
    patron: /\b_health\b|diagnostico|\bdebug\b/i,
    critico: true,
  },
  {
    id: 'CFG-04',
    categoria: 'Configuración',
    titulo: 'Ninguna respuesta devuelve las variables de entorno',
    detalle: 'No devolver process.env completo ni credenciales en una respuesta.',
    tipo: 'ausente',
    archivos: ['src/routes', 'src/graphql'],
    patron: /\.\.\.process\.env|JSON\.stringify\(\s*process\.env|:\s*process\.env\s*[,}]/,
    critico: true,
  },
  {
    id: 'CFG-05',
    categoria: 'Configuración',
    titulo: 'El contenedor no corre como root',
    detalle: 'Crear un usuario sin privilegios en el Dockerfile y usarlo con USER.',
    tipo: 'presente',
    archivos: ['Dockerfile'],
    patron: /^\s*USER\s+\w+/m,
    critico: false,
  },

  // -------------------------------------------------------------------------
  // 8. FALLAS PROPIAS DE GRAPHQL (21, 22 y 25 a 32)
  // -------------------------------------------------------------------------
  {
    id: 'GQL-21',
    categoria: 'GraphQL',
    titulo: 'formatError oculta el stack y el detalle interno (fallas 21-22)',
    detalle:
      'formatearError debe borrar extensions.stacktrace y devolver un mensaje genérico para los errores no previstos.',
    tipo: 'presente',
    archivos: ['src/graphql/seguridad.ts'],
    patron: /delete\s+extensiones\.stacktrace/,
    critico: true,
  },
  {
    id: 'GQL-25',
    categoria: 'GraphQL',
    titulo: 'Introspección desactivada en producción (falla 25)',
    detalle: 'introspection: entorno !== "production" en opcionesSeguridadApollo.',
    tipo: 'presente',
    archivos: ['src/graphql/seguridad.ts'],
    patron: /introspection\s*:\s*entorno\s*!==\s*['"]production['"]/,
    critico: true,
  },
  {
    id: 'GQL-26',
    categoria: 'GraphQL',
    titulo: 'Límite de alias por operación y de intentos de login (falla 26)',
    detalle: 'La regla limitarAlias debe estar en validationRules de Apollo.',
    tipo: 'presente',
    archivos: ['src/app.ts'],
    patron: /limitarAlias\s*\(/,
    critico: true,
  },
  {
    id: 'GQL-27',
    categoria: 'GraphQL',
    titulo: 'Profundidad máxima de consulta (falla 27)',
    detalle: 'La regla limitarProfundidad debe estar en validationRules de Apollo.',
    tipo: 'presente',
    archivos: ['src/app.ts'],
    patron: /limitarProfundidad\s*\(/,
    critico: true,
  },
  {
    id: 'GQL-28',
    categoria: 'GraphQL',
    titulo: 'Costo por operación y limit máximo (falla 28)',
    detalle: 'El plugin pluginCosto debe estar en plugins de Apollo y las listas usan normalizarLimit.',
    tipo: 'presente',
    archivos: ['src/app.ts'],
    patron: /plugins\s*:\s*\[[^\]]*pluginCosto\s*\(/,
    critico: true,
  },
  {
    id: 'GQL-29',
    categoria: 'GraphQL',
    titulo: 'Batching deshabilitado (falla 29)',
    detalle: 'allowBatchedHttpRequests: false en opcionesSeguridadApollo.',
    tipo: 'presente',
    archivos: ['src/graphql/seguridad.ts'],
    patron: /allowBatchedHttpRequests\s*:\s*false/,
    critico: true,
  },
  {
    id: 'GQL-30',
    categoria: 'GraphQL',
    titulo: 'Control de rol en el campo Mesa.pedidos (falla 30)',
    detalle:
      'El resolver de Mesa.pedidos debe llamar a exigirPersonal/exigirRol: una query pública no puede llegar a datos privados por una relación.',
    tipo: 'presente',
    archivos: ['src/graphql/pedidos.resolvers.ts'],
    patron: /Mesa\s*:\s*\{\s*pedidos[\s\S]{0,300}?exigir(Personal|Rol)\s*\(/,
    critico: true,
  },
  {
    id: 'GQL-31',
    categoria: 'GraphQL',
    titulo: 'Sin sugerencias que filtren el esquema (falla 31)',
    detalle: 'hideSchemaDetailsFromClientErrors: true en opcionesSeguridadApollo.',
    tipo: 'presente',
    archivos: ['src/graphql/seguridad.ts'],
    patron: /hideSchemaDetailsFromClientErrors\s*:\s*true/,
    critico: true,
  },
  {
    id: 'GQL-32',
    categoria: 'GraphQL',
    titulo: 'Tamaño de petición limitado a 100 KB (falla 32)',
    detalle: "express.json({ limit: '100kb' }) montado sobre /graphql antes del parser general.",
    tipo: 'presente',
    archivos: ['src/app.ts'],
    patron: /['"]\/graphql['"]\s*,\s*express\.json\(\s*\{\s*limit\s*:\s*['"]100kb['"]/,
    critico: true,
  },
];

/* ============================== evaluación ============================== */

function evaluar(control: Control): Resultado {
  const archivos = control.archivos.flatMap(listarArchivos);
  const hallazgos: Hallazgo[] = [];

  // Si no existe ninguno de los archivos a revisar, el control NO puede darse
  // por cumplido: se reporta como falla para no dar un falso positivo.
  if (archivos.length === 0) {
    return {
      ok: false,
      resumen: `no se encontró ${control.archivos.join(', ')} para revisar`,
      ejemplos: [],
    };
  }

  for (const absoluto of archivos) {
    if (control.excepcion) {
      const textoCompleto = fs.readFileSync(absoluto, 'utf8');
      if (control.excepcion.test(textoCompleto)) continue;
    }
    const hallazgo = buscarEnArchivo(absoluto, control.patron);
    if (hallazgo) hallazgos.push(hallazgo);
  }

  if (control.tipo === 'ausente') {
    return {
      ok: hallazgos.length === 0,
      resumen: hallazgos.length
        ? 'se encontró en ' + hallazgos.map((h) => `${h.archivo}:${h.linea}`).join(', ')
        : '',
      ejemplos: hallazgos.slice(0, 3).map((h) => `${h.archivo}:${h.linea}  ${h.frase}`),
    };
  }

  return {
    ok: hallazgos.length > 0,
    resumen: hallazgos.length
      ? 'implementado en ' + hallazgos.map((h) => `${h.archivo}:${h.linea}`).join(', ')
      : 'no se encontró la implementación',
    ejemplos: [],
  };
}

/* ============================== salida ============================== */

function color(texto: string, codigo: string): string {
  return process.stdout.isTTY ? `\x1b[${codigo}m${texto}\x1b[0m` : texto;
}

function imprimir(): void {
  console.log('');
  console.log(color('  CHECKLIST DE SEGURIDAD — CAFETERÍA ORIGEN (GraphQL)', '1;33'));
  console.log(color('  ' + '─'.repeat(60), '33'));
  console.log('');

  const categorias: string[] = [];
  for (const control of CONTROLES) {
    if (!categorias.includes(control.categoria)) categorias.push(control.categoria);
  }

  let criticosFallados = 0;
  let criticosTotales = 0;
  let avisos = 0;

  for (const categoria of categorias) {
    console.log(color(`  ${categoria.toUpperCase()}`, '1'));

    for (const control of CONTROLES.filter((c) => c.categoria === categoria)) {
      const r = evaluar(control);
      const icono = r.ok ? color('✔', '32') : control.critico ? color('✘', '31') : color('○', '33');

      if (control.critico) {
        criticosTotales += 1;
        if (!r.ok) criticosFallados += 1;
      } else if (!r.ok) {
        avisos += 1;
      }

      console.log(`    ${icono} ${control.id.padEnd(9)} ${control.titulo}`);

      if (!r.ok) {
        console.log(color(`               → ${r.resumen || control.detalle}`, '90'));
        r.ejemplos.forEach((e) => console.log(color(`                 ${e}`, '90')));
        console.log(color(`               Qué hacer: ${control.detalle}`, '90'));
      }
    }
    console.log('');
  }

  const aprobados = criticosTotales - criticosFallados;
  console.log(color('  ' + '─'.repeat(60), '33'));

  if (criticosFallados === 0) {
    console.log(color(`  ✔ Todos los controles críticos están cubiertos (${aprobados}/${criticosTotales}).`, '32'));
  } else {
    console.log(
      color(`  ✘ Faltan ${criticosFallados} control(es) crítico(s): ${aprobados}/${criticosTotales}.`, '31'),
    );
  }
  if (avisos > 0) {
    console.log(color(`  ○ ${avisos} control(es) recomendado(s) pendientes.`, '33'));
  }
  console.log('');
  console.log(color('  Recordá: este script sólo analiza el código. No explotás nada,', '90'));
  console.log(color('  observás los síntomas desde la interfaz y recién ahí corregís.', '90'));
  console.log('');

  if (criticosFallados > 0) process.exitCode = 1;
}

imprimir();