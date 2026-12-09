/* =============================================================================
   Cafetería Origen — lógica del sitio público
   ============================================================================= */
(function () {
  'use strict';

  var CARRITO_KEY = 'origen.carrito';

  var estado = {
    tipo: '',
    variedad: '',
    q: '',
    carrito: cargarCarrito(),
  };

  /* ---------------------------------------------------------------- utils */
  function $(sel) { return document.querySelector(sel); }

  function money(valor) {
    var n = Number(valor || 0);
    return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }

  // CORRECCIÓN XSS: todo el contenido dinámico se arma con nodos DOM y
  // textContent, que trata los datos como texto y nunca como HTML.
  function el(tag, clase, texto) {
    var nodo = document.createElement(tag);
    if (clase) nodo.className = clase;
    if (texto !== undefined && texto !== null) nodo.textContent = String(texto);
    return nodo;
  }

  function vaciar(nodo) {
    while (nodo.firstChild) nodo.removeChild(nodo.firstChild);
  }

  /* --------------------------------------------- operaciones GraphQL */
  // Los valores del usuario viajan siempre en variables, nunca en el texto.
  var PRODUCTOS = [
    'query Productos($filtro: FiltroProductos) {',
    '  productos(filtro: $filtro) {',
    '    id tipo nombre tamanio precio variedad { nombre descripcion }',
    '  }',
    '}',
  ].join('\n');

  var RESENAS = 'query Resenas { resenas { id autor texto puntaje creadaEn } }';

  // Arranque del sitio: menú y reseñas en una sola petición.
  var INICIO = [
    'query Inicio($filtro: FiltroProductos) {',
    '  productos(filtro: $filtro) {',
    '    id tipo nombre tamanio precio variedad { nombre descripcion }',
    '  }',
    '  resenas { id autor texto puntaje creadaEn }',
    '}',
  ].join('\n');

  var CREAR_PEDIDO = [
    'mutation CrearPedido($input: NuevoPedidoInput!) {',
    '  crearPedido(input: $input) { id total mesa { numero } }',
    '}',
  ].join('\n');

  var CREAR_RESENA = [
    'mutation CrearResena($texto: String!, $puntaje: Int!) {',
    '  crearResena(texto: $texto, puntaje: $puntaje) { id }',
    '}',
  ].join('\n');

  function construirFiltro(e) {
    var filtro = {};
    if (e.tipo) filtro.tipo = e.tipo;
    if (e.variedad) filtro.origen = e.variedad;
    if (e.q) filtro.texto = e.q;
    return filtro;
  }

  function armarPedido(mesa, carrito) {
    var input = {
      items: carrito.map(function (item) {
        return { productoId: String(item.id), cantidad: item.cantidad };
      }),
    };
    var texto = String(mesa || '').trim();
    if (texto !== '') {
      if (!/^\d+$/.test(texto)) {
        throw new Error('Ingresá el número de mesa (solo números) o dejalo vacío para retirar en la barra.');
      }
      input.mesaId = Number(texto);
    }
    return { input: input };
  }

  function cargarProductos(cliente, e) {
    return cliente.consultar(PRODUCTOS, { filtro: construirFiltro(e) }).then(function (data) {
      return data.productos;
    });
  }

  function cargarInicio(cliente, e) {
    return cliente.consultar(INICIO, { filtro: construirFiltro(e) }).then(function (data) {
      return { productos: data.productos, resenas: data.resenas };
    });
  }

  function crearPedido(cliente, mesa, carrito) {
    return Promise.resolve().then(function () {
      return cliente.consultar(CREAR_PEDIDO, armarPedido(mesa, carrito));
    });
  }

  function crearResena(cliente, texto, puntaje) {
    return cliente.consultar(CREAR_RESENA, { texto: texto, puntaje: puntaje });
  }

  function guardarCarrito() {
    try {
      localStorage.setItem(CARRITO_KEY, JSON.stringify(estado.carrito));
    } catch (e) { /* almacenamiento no disponible */ }
  }

  function cargarCarrito() {
    try {
      return JSON.parse(localStorage.getItem(CARRITO_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  /* ------------------------------------------------------------- catálogo */
  function cargarCatalogo() {
    return cargarProductos(window.GraphQL, estado).then(
      function (productos) {
        renderProductos(productos);
        renderResultado(estado.q, productos.length);
      },
      function (e) { renderErrorProductos(e.message); },
    );
  }

  function renderProductos(productos) {
    var grid = $('#productos-grid');
    vaciar(grid);

    if (!productos || productos.length === 0) {
      grid.appendChild(el('p', 'empty', 'No encontramos productos con esos filtros.'));
      return;
    }

    productos.forEach(function (p) {
      window.__productos[p.id] = p;

      var tarjeta = el('article', 'product-card');

      var arriba = el('div', 'product-top');
      arriba.appendChild(el('h3', 'product-name', p.nombre));
      arriba.appendChild(el('span', 'product-price', money(p.precio)));
      tarjeta.appendChild(arriba);

      var tags = el('div', 'product-tags');
      tags.appendChild(el('span', 'tag', p.tipo));
      if (p.variedad) tags.appendChild(el('span', 'tag tag-origen', p.variedad.nombre));
      if (p.tamanio) tags.appendChild(el('span', 'tag', p.tamanio));
      tarjeta.appendChild(tags);

      tarjeta.appendChild(el('p', 'product-desc', p.variedad ? p.variedad.descripcion : ''));

      var boton = el('button', 'btn btn-ghost btn-agregar', 'Agregar');
      boton.setAttribute('data-id', String(p.id));
      tarjeta.appendChild(boton);

      grid.appendChild(tarjeta);
    });
  }

  function renderResultado(q, total) {
    var cont = $('#resultado-busqueda');

    if (q) {
      var fuerte = document.createElement('strong');
      fuerte.textContent = q;
      cont.textContent = '';
      cont.append('Resultados para ', fuerte, ' — ' + total + ' producto(s)');
    } else {
      cont.textContent = total + ' producto(s) en el menú';
    }
  }

  function renderErrorProductos(mensaje) {
    var grid = $('#productos-grid');
    vaciar(grid);
    grid.appendChild(el('p', 'empty', 'No se pudo cargar el menú: ' + (mensaje || 'error desconocido')));
  }

  /* --------------------------------------------------------------- carrito */
  function agregarAlCarrito(productoId) {
    var existente = null;
    for (var i = 0; i < estado.carrito.length; i++) {
      if (String(estado.carrito[i].id) === String(productoId)) existente = estado.carrito[i];
    }
    if (existente) {
      existente.cantidad += 1;
    } else {
      estado.carrito.push({
        id: productoId,
        nombre: window.__productos[productoId] ? window.__productos[productoId].nombre : 'Producto',
        precio: window.__productos[productoId] ? window.__productos[productoId].precio : 0,
        cantidad: 1,
      });
    }
    guardarCarrito();
    renderCarrito();
  }

  function cambiarCantidad(indice, delta) {
    var item = estado.carrito[indice];
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function quitarDelCarrito(indice) {
    estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function botonCarrito(texto, accion, indice, clase) {
    var b = el('button', clase || '', texto);
    b.type = 'button';
    b.setAttribute('data-acc', accion);
    b.setAttribute('data-i', String(indice));
    return b;
  }

  function renderCarrito() {
    var cont = $('#carrito');
    var lista = $('#resumen-carrito');
    var total = 0;

    vaciar(cont);
    vaciar(lista);

    if (estado.carrito.length === 0) {
      cont.appendChild(el('p', 'empty', 'El carrito está vacío.'));
      $('#resumen-total').textContent = money(0);
      return;
    }

    estado.carrito.forEach(function (item, i) {
      var subtotal = item.precio * item.cantidad;
      total += subtotal;

      var fila = el('div', 'cart-item');

      var info = el('div');
      info.appendChild(el('div', 'cart-item-name', item.nombre));
      info.appendChild(el('div', 'cart-item-meta', money(item.precio) + ' c/u'));
      fila.appendChild(info);

      var cantidad = el('div', 'qty-control');
      cantidad.appendChild(botonCarrito('−', 'menos', i));
      cantidad.appendChild(el('span', '', item.cantidad));
      cantidad.appendChild(botonCarrito('+', 'mas', i));
      fila.appendChild(cantidad);

      var derecha = el('div');
      derecha.appendChild(el('div', 'cart-item-price', money(subtotal)));
      derecha.appendChild(botonCarrito('Quitar', 'quitar', i, 'link-danger'));
      fila.appendChild(derecha);

      cont.appendChild(fila);

      var li = el('li');
      li.appendChild(el('span', '', item.nombre + ' × ' + item.cantidad));
      li.appendChild(el('span', '', money(subtotal)));
      lista.appendChild(li);
    });

    $('#resumen-total').textContent = money(total);
  }

  /* ---------------------------------------------------------------- pedidos */
  function enviarPedido(evento) {
    evento.preventDefault();
    var feedback = $('#pedido-feedback');
    feedback.className = 'form-feedback';
    feedback.textContent = 'Enviando…';

    crearPedido(window.GraphQL, $('#pedido-mesa').value, estado.carrito).then(function (data) {
      var p = data.crearPedido;
      feedback.className = 'form-feedback is-ok';
      feedback.textContent = '¡Pedido #' + p.id + ' recibido! Total ' + money(p.total) + '. ' +
        (p.mesa ? 'Te atendemos en la mesa ' + p.mesa.numero + '.' : 'Lo retirás en la barra.');
      estado.carrito = [];
      guardarCarrito();
      renderCarrito();
      $('#form-pedido').reset();
    }).catch(function (e) {
      // El carrito se conserva: el cliente puede corregir y reintentar.
      feedback.className = 'form-feedback is-error';
      feedback.textContent = 'No pudimos enviar el pedido: ' + e.message;
    });
  }

  /* --------------------------------------------------------------- reseñas */
  function renderResenas(resenas) {
    var cont = $('#lista-resenas');
    vaciar(cont);

    if (resenas.length === 0) {
      cont.appendChild(el('p', 'empty', 'Todavía no hay reseñas. ¡Sé el primero!'));
      return;
    }

    resenas.forEach(function (c) {
      var estrellas = '';
      for (var i = 0; i < Number(c.puntaje || 0); i++) estrellas += '★';

      var nota = el('article', 'review');

      var cabecera = el('div', 'review-head');
      cabecera.appendChild(el('span', 'review-author', c.autor));
      cabecera.appendChild(el('span', 'review-stars', estrellas));
      nota.appendChild(cabecera);

      nota.appendChild(el('p', 'review-text', c.texto));
      cont.appendChild(nota);
    });
  }

  function cargarReseñas() {
    return window.GraphQL.consultar(RESENAS, {}).then(
      function (data) { return data.resenas; },
      function () { return []; },
    ).then(renderResenas);
  }

  function mostrarInicio(datos) {
    renderProductos(datos.productos);
    renderResultado(estado.q, datos.productos.length);
    renderResenas(datos.resenas);
  }

  // Si la petición única falla, se reintenta por separado para no perder el menú.
  function cargaDeRespaldo() {
    cargarCatalogo();
    cargarReseñas();
  }

  function enviarReseña(evento) {
    evento.preventDefault();
    var feedback = $('#resena-feedback');
    feedback.className = 'form-feedback';
    feedback.textContent = 'Publicando…';

    crearResena(window.GraphQL, $('#resena-texto').value, Number($('#resena-calificacion').value))
      .then(function () {
        feedback.className = 'form-feedback is-ok';
        feedback.textContent = '¡Gracias por tu reseña!';
        $('#form-resena').reset();
        cargarReseñas();
      })
      .catch(function (e) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'No se pudo publicar: ' + e.message;
      });
  }

  /* ------------------------------------------------------------- listeners */
  function init() {
    window.__productos = {};

    // filtros
    document.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('is-active'); });
        chip.classList.add('is-active');
        estado.tipo = chip.getAttribute('data-tipo');
        cargarCatalogo();
      });
    });

    $('#filtro-variedad').addEventListener('change', function (e) {
      estado.variedad = e.target.value;
      cargarCatalogo();
    });

    var temporizador = null;
    $('#filtro-busqueda').addEventListener('input', function (e) {
      estado.q = e.target.value;
      clearTimeout(temporizador);
      temporizador = setTimeout(cargarCatalogo, 250);
    });

    // Carrito (delegación de eventos)
    $('#productos-grid').addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-agregar');
      if (!btn) return;
      agregarAlCarrito(btn.getAttribute('data-id'));
    });

    $('#carrito').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var i = Number(btn.getAttribute('data-i'));
      var accion = btn.getAttribute('data-acc');
      if (accion === 'mas') cambiarCantidad(i, 1);
      else if (accion === 'menos') cambiarCantidad(i, -1);
      else if (accion === 'quitar') quitarDelCarrito(i);
    });

    $('#form-pedido').addEventListener('submit', enviarPedido);
    $('#form-resena').addEventListener('submit', enviarReseña);

    // Carga inicial
    cargarInicio(window.GraphQL, estado).then(mostrarInicio, cargaDeRespaldo);
    renderCarrito();
  }

  var api = {
    PRODUCTOS: PRODUCTOS,
    RESENAS: RESENAS,
    CREAR_PEDIDO: CREAR_PEDIDO,
    CREAR_RESENA: CREAR_RESENA,
    construirFiltro: construirFiltro,
    armarPedido: armarPedido,
    cargarProductos: cargarProductos,
    crearPedido: crearPedido,
    crearResena: crearResena,
    INICIO: INICIO,
    cargarInicio: cargarInicio,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();