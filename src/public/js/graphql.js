/* =============================================================================
   Cafetería Origen — cliente GraphQL y excepción REST para subir imágenes
   Centraliza las llamadas del front a /graphql y a la ruta REST de imágenes.
   ============================================================================= */
(function () {
  'use strict';

  var ENDPOINT = '/graphql';
  var URL_TOKEN_CSRF = '/api/csrf-token';

  // Las operaciones siempre llevan nombre: los logs y los mocks las identifican.
  var OPERACION_CON_NOMBRE = /^\s*(query|mutation)\s+[A-Za-z_][A-Za-z0-9_]*/;

  function crearError(mensaje, codigo, extra) {
    var error = new Error(mensaje);
    error.name = 'ErrorGraphQL';
    error.code = codigo;
    if (extra) {
      error.errores = extra.errores;
      error.data = extra.data;
      error.status = extra.status;
    }
    return error;
  }

  // Lee la cookie csrf-token (el servidor la entrega en /api/csrf-token).
  function leerCookie(nombre) {
    var partes = document.cookie ? document.cookie.split('; ') : [];
    for (var i = 0; i < partes.length; i++) {
      var igual = partes[i].indexOf('=');
      if (igual > -1 && partes[i].substring(0, igual) === nombre) {
        return decodeURIComponent(partes[i].substring(igual + 1));
      }
    }
    return '';
  }

  // Pide el token CSRF (requiere sesión). Devuelve '' si no se pudo obtener.
  function pedirToken() {
    return fetch(URL_TOKEN_CSRF, { credentials: 'same-origin' })
      .then(function (res) { return res.json(); })
      .then(function (cuerpo) {
        if (cuerpo && typeof cuerpo.token === 'string') return cuerpo.token;
        return leerCookie('csrf-token');
      })
      .catch(function () { return ''; });
  }

  // El servidor exige el token en la cookie, la cabecera X-CSRF-Token y el body.
  function enviar(operacion, variables, token) {
    var cuerpo = { query: operacion, variables: variables };
    var cabeceras = { 'Content-Type': 'application/json' };

    if (token) {
      cuerpo._csrf = token;
      cabeceras['X-CSRF-Token'] = token;
    }

    return fetch(ENDPOINT, {
      method: 'POST',
      credentials: 'same-origin',
      headers: cabeceras,
      body: JSON.stringify(cuerpo),
    }).then(
      function (res) {
        return res.json().then(
          function (json) { return { res: res, json: json }; },
          function () {
            throw crearError(
              'El servidor devolvió una respuesta inválida. Probá de nuevo.',
              'RESPUESTA_INVALIDA',
              { status: res.status },
            );
          },
        );
      },
      function () {
        throw crearError(
          'No se pudo conectar con el servidor. Revisá tu conexión.',
          'NETWORK_ERROR',
        );
      },
    );
  }

  // Convierte la respuesta en datos o en un error con el message del servidor.
  function resolver(resultado) {
    var res = resultado.res;
    var json = resultado.json || {};

    // Un error de GraphQL llega con HTTP 200: siempre se revisa errors.
    if (Array.isArray(json.errors) && json.errors.length > 0) {
      var primero = json.errors[0] || {};
      var extensiones = primero.extensions || {};
      throw crearError(
        typeof primero.message === 'string' ? primero.message : 'Ocurrió un error.',
        extensiones.code || 'ERROR_DESCONOCIDO',
        { errores: json.errors, data: json.data, status: res.status },
      );
    }

    if (!res.ok) {
      throw crearError(
        typeof json.error === 'string'
          ? json.error
          : 'El servidor respondió con un error (HTTP ' + res.status + ').',
        'HTTP_' + res.status,
        { status: res.status },
      );
    }

    return json.data;
  }

  function esRechazoDeCsrf(resultado) {
    var json = resultado.json || {};
    var sinErroresGraphql = !Array.isArray(json.errors);
    return resultado.res.status === 403 && sinErroresGraphql;
  }

  /**
   * Ejecuta una operación GraphQL con nombre.
   * Los valores del usuario van siempre en `variables`, nunca dentro del texto.
   * Devuelve una promesa con `data`, o rechaza con un Error cuyo `message` es
   * apto para mostrarse con textContent.
   */
  function consultar(operacion, variables) {
    if (typeof operacion !== 'string' || !OPERACION_CON_NOMBRE.test(operacion)) {
      return Promise.reject(
        crearError(
          'La operación GraphQL debe tener nombre (por ejemplo, "query Menu { ... }").',
          'OPERACION_SIN_NOMBRE',
        ),
      );
    }

    var vars = variables || {};

    return enviar(operacion, vars, leerCookie('csrf-token')).then(function (resultado) {
      // 403 sin errors de GraphQL: el token CSRF faltaba o venció. El servidor
      // lo rechaza antes de ejecutar nada, así que reintentar una vez es seguro.
      if (!esRechazoDeCsrf(resultado)) return resolver(resultado);

      return pedirToken().then(function (token) {
        if (!token) return resolver(resultado);
        return enviar(operacion, vars, token).then(resolver);
      });
    });
  }

  var TAMANO_MAXIMO_IMAGEN = 2 * 1024 * 1024;

  function convertirArchivoBase64(archivo) {
    return new Promise(function (resolve, reject) {
      if (typeof FileReader === 'undefined') {
        reject(crearError('Este navegador no permite leer el archivo.', 'FILE_READER_NO_DISPONIBLE'));
        return;
      }

      var lector = new FileReader();
      lector.onload = function () {
        if (typeof lector.result !== 'string') {
          reject(crearError('No se pudo leer el archivo.', 'ARCHIVO_INVALIDO'));
          return;
        }

        var separador = lector.result.indexOf(',');
        if (separador < 0) {
          reject(crearError('No se pudo leer el archivo.', 'ARCHIVO_INVALIDO'));
          return;
        }

        resolve(lector.result.slice(separador + 1));
      };
      lector.onerror = function () {
        reject(crearError('No se pudo leer el archivo.', 'ARCHIVO_INVALIDO'));
      };
      lector.readAsDataURL(archivo);
    });
  }

  function enviarImagen(nombre, contenidoBase64, token) {
    var cuerpo = { nombre: nombre, contenidoBase64: contenidoBase64 };
    var cabeceras = { 'Content-Type': 'application/json' };

    if (token) {
      cuerpo._csrf = token;
      cabeceras['X-CSRF-Token'] = token;
    }

    return fetch('/api/admin/imagenes', {
      method: 'POST',
      credentials: 'same-origin',
      headers: cabeceras,
      body: JSON.stringify(cuerpo),
    }).then(
      function (res) {
        return res.json().then(
          function (json) { return { res: res, json: json }; },
          function () {
            throw crearError(
              'El servidor devolvió una respuesta inválida. Probá de nuevo.',
              'RESPUESTA_INVALIDA',
              { status: res.status },
            );
          },
        );
      },
      function () {
        throw crearError(
          'No se pudo conectar con el servidor. Revisá tu conexión.',
          'NETWORK_ERROR',
        );
      },
    );
  }

  function resolverSubida(resultado) {
    var res = resultado.res;
    var json = resultado.json || {};

    if (!res.ok) {
      throw crearError(
        typeof json.error === 'string'
          ? json.error
          : 'El servidor respondió con un error (HTTP ' + res.status + ').',
        'HTTP_' + res.status,
        { status: res.status },
      );
    }

    return json;
  }

  function esRechazoDeCsrfEnSubida(resultado) {
    var json = resultado.json || {};
    return resultado.res.status === 403 && json.error === 'Token CSRF inválido o ausente.';
  }

  function subirImagen(archivo) {
    if (!archivo || typeof archivo.name !== 'string') {
      return Promise.reject(crearError('Elegí una imagen para subir.', 'ARCHIVO_REQUERIDO'));
    }

    if (typeof archivo.size === 'number' && archivo.size === 0) {
      return Promise.reject(crearError('El archivo está vacío.', 'ARCHIVO_INVALIDO'));
    }

    if (typeof archivo.size === 'number' && archivo.size > TAMANO_MAXIMO_IMAGEN) {
      return Promise.reject(crearError('La imagen supera el tamaño máximo de 2 MB.', 'ARCHIVO_DEMASIADO_GRANDE'));
    }

    return convertirArchivoBase64(archivo).then(function (contenidoBase64) {
      return enviarImagen(archivo.name, contenidoBase64, leerCookie('csrf-token')).then(function (resultado) {
        if (!esRechazoDeCsrfEnSubida(resultado)) return resolverSubida(resultado);

        // El servidor rechaza el token antes de guardar el archivo; ese 403 se puede reintentar.
        return pedirToken().then(function (token) {
          if (!token) return resolverSubida(resultado);
          return enviarImagen(archivo.name, contenidoBase64, token).then(resolverSubida);
        });
      });
    });
  }

  var cliente = { consultar: consultar, subirImagen: subirImagen };

  if (typeof window !== 'undefined') window.GraphQL = cliente;
  if (typeof module !== 'undefined' && module.exports) module.exports = cliente;
})();