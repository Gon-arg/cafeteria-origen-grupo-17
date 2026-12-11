/* =============================================================================
   Cafetería Origen — panel de administración sobre GraphQL
   La subida de imágenes usa la excepción REST centralizada en graphql.js.
   ============================================================================= */
(function () {
  'use strict';

  var ESTADOS = ['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO'];
  var ROLES = ['ADMIN', 'BARISTA', 'MOZO', 'CLIENTE'];

  // Solo comodidad de interfaz: la autorización real se controla en el servidor.
  var VISTAS_POR_ROL = {
    ADMIN: ['pedidos', 'reportes', 'usuarios', 'herramientas'],
    BARISTA: ['pedidos'],
    MOZO: ['pedidos'],
    CLIENTE: [],
  };

  /* --------------------------------------------- operaciones GraphQL */
  // Los valores del usuario viajan siempre en variables, nunca en el texto.
  var LOGIN = 'mutation Login($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { id usuario rol } }';
  var LOGOUT = 'mutation Logout { logout }';
  var YO = 'query Yo { yo { id usuario rol } }';
  var PEDIDOS = 'query PedidosPanel { pedidos { id estado total creadoEn mesa { numero } } }';
  var CAMBIAR_ESTADO = 'mutation CambiarEstadoPedido($id: ID!, $estado: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $estado) { id estado } }';
  var USUARIOS = 'query Usuarios { usuarios { id usuario rol } }';
  var CAMBIAR_ROL = 'mutation CambiarRol($usuarioId: ID!, $rol: Rol!) { cambiarRol(usuarioId: $usuarioId, rol: $rol) { id rol } }';
  var REPORTE = 'query ReportePorOrigen($desde: String, $hasta: String) { reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado } }';
  var PROBAR_CONEXION = 'mutation ProbarConexion($host: String!) { probarConexion(host: $host) }';

  function vistasPermitidas(rol) {
    return (rol && VISTAS_POR_ROL[rol] ? VISTAS_POR_ROL[rol] : []).slice();
  }

  function iniciarSesion(cliente, usuario, contrasena) {
    return cliente.consultar(LOGIN, { usuario: usuario, contrasena: contrasena })
      .then(function (data) { return data.login; });
  }

  function sesionActual(cliente) {
    return cliente.consultar(YO, {}).then(function (data) { return data.yo; });
  }

  function cerrarSesionRemota(cliente) {
    return cliente.consultar(LOGOUT, {});
  }

  function cargarPedidos(cliente) {
    return cliente.consultar(PEDIDOS, {}).then(function (data) { return data.pedidos; });
  }

  function cambiarEstado(cliente, id, estado) {
    return cliente.consultar(CAMBIAR_ESTADO, { id: id, estado: estado });
  }

  function cargarUsuarios(cliente) {
    return cliente.consultar(USUARIOS, {}).then(function (data) { return data.usuarios; });
  }

  function cambiarRol(cliente, usuarioId, rol) {
    return cliente.consultar(CAMBIAR_ROL, { usuarioId: usuarioId, rol: rol });
  }

  function cargarReporte(cliente, desde, hasta) {
    var variables = {};
    if (desde) variables.desde = desde;
    if (hasta) variables.hasta = hasta;
    return cliente.consultar(REPORTE, variables).then(function (data) { return data.reportePorOrigen; });
  }

  function probarConexion(cliente, host) {
    return cliente.consultar(PROBAR_CONEXION, { host: host })
      .then(function (data) { return data.probarConexion; });
  }

  var api = {
    LOGIN: LOGIN, LOGOUT: LOGOUT, YO: YO, PEDIDOS: PEDIDOS,
    CAMBIAR_ESTADO: CAMBIAR_ESTADO, USUARIOS: USUARIOS, CAMBIAR_ROL: CAMBIAR_ROL,
    REPORTE: REPORTE, PROBAR_CONEXION: PROBAR_CONEXION,
    vistasPermitidas: vistasPermitidas,
    iniciarSesion: iniciarSesion,
    sesionActual: sesionActual,
    cargarPedidos: cargarPedidos,
    cambiarEstado: cambiarEstado,
    cargarUsuarios: cargarUsuarios,
    cambiarRol: cambiarRol,
    cargarReporte: cargarReporte,
    probarConexion: probarConexion,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  /* ------------------------------------------------------- pantalla */
  var usuario = null;

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function money(valor) {
    return Number(valor || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }

  // CORRECCIÓN XSS: todo el contenido dinámico se arma con nodos DOM y textContent.
  function el(tag, clase, texto) {
    var nodo = document.createElement(tag);
    if (clase) nodo.className = clase;
    if (texto !== undefined && texto !== null) nodo.textContent = String(texto);
    return nodo;
  }

  function vaciar(nodo) {
    while (nodo.firstChild) nodo.removeChild(nodo.firstChild);
  }

  function encabezado(columnas) {
    var thead = el('thead');
    var tr = el('tr');
    columnas.forEach(function (c) { tr.appendChild(el('th', c[1] || '', c[0])); });
    thead.appendChild(tr);
    return thead;
  }

  function filaVacia(tabla, texto, columnas) {
    vaciar(tabla);
    var tbody = el('tbody');
    var tr = el('tr');
    var td = el('td', 'empty', texto);
    td.colSpan = columnas;
    tr.appendChild(td);
    tbody.appendChild(tr);
    tabla.appendChild(tbody);
  }

  function feedback(caja, mensaje, ok) {
    caja.className = 'form-feedback ' + (ok ? 'is-ok' : 'is-error');
    caja.textContent = mensaje;
  }

  function selector(opciones, actual, clase, atributo, valorAtributo) {
    var select = el('select', clase);
    select.setAttribute(atributo, String(valorAtributo));
    opciones.forEach(function (o) {
      var op = el('option', '', o);
      op.value = o;
      if (o === actual) op.selected = true;
      select.appendChild(op);
    });
    return select;
  }

  /* ------------------------------------------------------------ sesión */
  function entrar(u) {
    usuario = u;
    $('#vista-login').hidden = true;
    $('#vista-panel').hidden = false;

    var cont = $('#admin-user');
    vaciar(cont);
    cont.append('Sesión de ', el('strong', '', u.usuario), ' · rol: ', el('strong', '', u.rol));
    $('#panel-bienvenida').textContent = 'Hola, ' + u.usuario;

    var permitidas = vistasPermitidas(u.rol);
    $$('.tab').forEach(function (t) { t.hidden = permitidas.indexOf(t.getAttribute('data-vista')) === -1; });
    if (permitidas.length > 0) activarVista(permitidas[0]);
    $('#aviso-panel').textContent = permitidas.length === 0 ? 'Tu rol no tiene acceso al panel.' : '';
    cargarTodo();
  }

  function salir() {
    usuario = null;
    $('#vista-login').hidden = false;
    $('#vista-panel').hidden = true;
    $('#admin-user').textContent = '';
  }

  function enviarLogin(evento) {
    evento.preventDefault();
    var caja = $('#login-feedback');
    caja.className = 'form-feedback';
    iniciarSesion(window.GraphQL, $('#login-usuario').value, $('#login-password').value)
      .then(entrar)
      .catch(function (e) { feedback(caja, 'No pudimos iniciar sesión: ' + e.message, false); });
  }

  function cerrarSesion() {
    cerrarSesionRemota(window.GraphQL).then(salir, salir);
  }

  /* ----------------------------------------------------------- pedidos */
  function puedeCambiarEstado() {
    return usuario && (usuario.rol === 'ADMIN' || usuario.rol === 'BARISTA');
  }

  function renderPedidos(filas) {
    var tabla = $('#tabla-pedidos');
    var conAcciones = puedeCambiarEstado();
    var columnas = [['#'], ['Mesa'], ['Estado'], ['Total', 'num'], ['Fecha']];
    if (conAcciones) columnas.push(['Acciones']);

    if (!filas || filas.length === 0) {
      filaVacia(tabla, 'No hay pedidos.', columnas.length);
      return;
    }
    vaciar(tabla);
    tabla.appendChild(encabezado(columnas));
    var tbody = el('tbody');
    filas.forEach(function (p) {
      var tr = el('tr');
      tr.appendChild(el('td', '', p.id));
      tr.appendChild(el('td', '', p.mesa ? p.mesa.numero : 'Barra'));
      var tdEstado = el('td');
      tdEstado.appendChild(el('span', 'badge badge-' + String(p.estado).toLowerCase(), p.estado));
      tr.appendChild(tdEstado);
      tr.appendChild(el('td', 'num', money(p.total)));
      tr.appendChild(el('td', '', new Date(p.creadoEn).toLocaleString('es-AR')));
      if (conAcciones) {
        var tdAcc = el('td');
        tdAcc.appendChild(selector(ESTADOS, p.estado, 'sel-estado', 'data-pedido', p.id));
        tr.appendChild(tdAcc);
      }
      tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);
  }

  function refrescarPedidos() {
    return cargarPedidos(window.GraphQL).then(renderPedidos, function (e) {
      filaVacia($('#tabla-pedidos'), e.message, 6);
    });
  }

  function alCambiarEstado(evento) {
    var select = evento.target.closest('.sel-estado');
    if (!select) return;
    cambiarEstado(window.GraphQL, select.getAttribute('data-pedido'), select.value)
      .then(refrescarPedidos, function (e) {
        $('#pedidos-feedback').textContent = e.message;
        refrescarPedidos();
      });
  }

  /* ---------------------------------------------------------- reportes */
  function consultarReporte() {
    var tabla = $('#tabla-ventas');
    var caja = $('#reporte-feedback');
    caja.textContent = '';
    cargarReporte(window.GraphQL, $('#reporte-desde').value, $('#reporte-hasta').value).then(
      function (filas) {
        if (filas.length === 0) { filaVacia(tabla, 'Sin ventas en ese período.', 3); return; }
        vaciar(tabla);
        tabla.appendChild(encabezado([['Origen'], ['Unidades', 'num'], ['Facturado', 'num']]));
        var tbody = el('tbody');
        filas.forEach(function (f) {
          var tr = el('tr');
          tr.appendChild(el('td', '', f.origen));
          tr.appendChild(el('td', 'num', f.unidades));
          tr.appendChild(el('td', 'num', money(f.facturado)));
          tbody.appendChild(tr);
        });
        tabla.appendChild(tbody);
      },
      function (e) { feedback(caja, e.message, false); },
    );
  }

  /* ---------------------------------------------------------- usuarios */
  function refrescarUsuarios() {
    var tabla = $('#tabla-usuarios');
    return cargarUsuarios(window.GraphQL).then(function (usuarios) {
      vaciar(tabla);
      tabla.appendChild(encabezado([['#'], ['Usuario'], ['Rol'], ['Cambiar rol']]));
      var tbody = el('tbody');
      usuarios.forEach(function (u) {
        var tr = el('tr');
        tr.appendChild(el('td', '', u.id));
        tr.appendChild(el('td', '', u.usuario));
        var tdRol = el('td');
        tdRol.appendChild(el('span', u.rol === 'ADMIN' ? 'badge badge-admin' : 'badge', u.rol));
        tr.appendChild(tdRol);
        var tdAcc = el('td');
        tdAcc.appendChild(selector(ROLES, u.rol, 'sel-rol', 'data-usuario', u.id));
        tr.appendChild(tdAcc);
        tbody.appendChild(tr);
      });
      tabla.appendChild(tbody);
    }, function (e) { filaVacia(tabla, e.message, 4); });
  }

  function alCambiarRol(evento) {
    var select = evento.target.closest('.sel-rol');
    if (!select) return;
    cambiarRol(window.GraphQL, select.getAttribute('data-usuario'), select.value)
      .then(function () { $('#usuarios-feedback').textContent = ''; refrescarUsuarios(); },
        function (e) { feedback($('#usuarios-feedback'), e.message, false); refrescarUsuarios(); });
  }

  /* ------------------------------------------------------ herramientas */
  function enviarImagen(evento) {
    evento.preventDefault();

    var formulario = $('#form-subir-imagen');
    var archivo = $('#archivo-imagen').files[0];
    var boton = formulario.querySelector('button[type="submit"]');
    var caja = $('#imagen-feedback');

    if (!archivo) {
      feedback(caja, 'Elegí una imagen para subir.', false);
      return;
    }

    boton.disabled = true;
    caja.className = 'form-feedback';
    caja.textContent = 'Subiendo imagen…';

    window.GraphQL.subirImagen(archivo).then(
      function (resultado) {
        var mensaje = resultado && typeof resultado.url === 'string'
          ? 'Imagen subida. URL: ' + resultado.url
          : 'Imagen subida.';
        feedback(caja, mensaje, true);
        formulario.reset();
      },
      function (e) {
        feedback(caja, e.message, false);
      },
    ).then(function () {
      boton.disabled = false;
    });
  }

  function enviarConexion(evento) {
    evento.preventDefault();
    var salida = $('#salida-conexion');
    salida.textContent = 'Probando…';
    probarConexion(window.GraphQL, $('#conexion-host').value).then(
      function (ok) { salida.textContent = ok ? 'El servidor respondió.' : 'El servidor no respondió.'; },
      function (e) { salida.textContent = e.message; },
    );
  }

  /* -------------------------------------------------------------- tabs */
  function activarVista(vista) {
    $$('.tab').forEach(function (t) { t.classList.toggle('is-active', t.getAttribute('data-vista') === vista); });
    $$('.tab-panel').forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-panel') === vista); });
  }

  function activarTab(evento) {
    var tab = evento.target.closest('.tab');
    if (tab) activarVista(tab.getAttribute('data-vista'));
  }

  function cargarTodo() {
    var permitidas = vistasPermitidas(usuario && usuario.rol);
    if (permitidas.indexOf('pedidos') > -1) refrescarPedidos();
    if (permitidas.indexOf('usuarios') > -1) refrescarUsuarios();
  }

  function init() {
    // CORRECCIÓN XSS de DOM: el parámetro de la URL se inserta como texto.
    var objetivo = new URLSearchParams(window.location.search).get('vista');
    if (objetivo) $('#panel-bienvenida').textContent = 'Panel ' + objetivo;

    $('#form-login').addEventListener('submit', enviarLogin);
    $('#btn-logout').addEventListener('click', cerrarSesion);
    $('#btn-refrescar').addEventListener('click', cargarTodo);
    $('#tabs').addEventListener('click', activarTab);
    $('#tabla-pedidos').addEventListener('change', alCambiarEstado);
    $('#tabla-usuarios').addEventListener('change', alCambiarRol);
    $('#btn-reporte').addEventListener('click', consultarReporte);
    $('#form-subir-imagen').addEventListener('submit', enviarImagen);
    $('#form-conexion').addEventListener('submit', enviarConexion);

    // ¿Ya hay sesión?
    sesionActual(window.GraphQL).then(function (u) { if (u) entrar(u); }, function () { /* sin sesión */ });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();