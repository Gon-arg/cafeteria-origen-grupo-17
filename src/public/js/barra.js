/* Cola de la barra: pedidos PENDIENTE y EN_PREPARACION en una sola consulta. */
(function () {
  'use strict';

  var INTERVALO_MS = 10000;

  var COLA = [
    'query ColaBarra {',
    '  pendientes: pedidos(estado: PENDIENTE) { ...CamposPedido }',
    '  enPreparacion: pedidos(estado: EN_PREPARACION) { ...CamposPedido }',
    '}',
    'fragment CamposPedido on Pedido {',
    '  id estado total creadoEn',
    '  mesa { numero }',
    '  items { cantidad producto { nombre } }',
    '}',
  ].join('\n');

  var AVANZAR = [
    'mutation CambiarEstadoPedido($id: ID!, $estado: EstadoPedido!) {',
    '  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }',
    '}',
  ].join('\n');

  var SIGUIENTE = { PENDIENTE: 'EN_PREPARACION', EN_PREPARACION: 'LISTO' };
  var TEXTO_BOTON = { PENDIENTE: 'Empezar a preparar', EN_PREPARACION: 'Marcar como listo' };

  function siguienteEstado(estado) {
    return SIGUIENTE[estado] || null;
  }

  function cargarCola(cliente) {
    return cliente.consultar(COLA, {}).then(function (data) {
      return data.pendientes.concat(data.enPreparacion).sort(function (a, b) {
        return a.creadoEn < b.creadoEn ? -1 : a.creadoEn > b.creadoEn ? 1 : 0;
      });
    });
  }

  function avanzar(cliente, id, estado) {
    return cliente.consultar(AVANZAR, { id: id, estado: estado });
  }

  var api = {
    INTERVALO_MS: INTERVALO_MS,
    COLA: COLA,
    AVANZAR: AVANZAR,
    siguienteEstado: siguienteEstado,
    cargarCola: cargarCola,
    avanzar: avanzar,
  };

  /* ---- Pantalla (solo en el navegador) ---- */
  function el(tag, clase, texto) {
    var nodo = document.createElement(tag);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  function iniciar() {
    var lista = document.getElementById('cola');
    var aviso = document.getElementById('aviso');
    var cliente = window.GraphQL;

    function mostrarAviso(mensaje) {
      aviso.textContent = mensaje || '';
    }

    function tarjeta(p) {
      var art = el('article', 'card');
      var mesa = p.mesa ? 'Mesa ' + p.mesa.numero : 'Para retirar';
      art.appendChild(el('h3', '', 'Pedido #' + p.id + ' · ' + mesa));
      art.appendChild(el('p', '', p.estado === 'PENDIENTE' ? 'Pendiente' : 'En preparación'));
      var ul = el('ul');
      p.items.forEach(function (i) {
        ul.appendChild(el('li', '', i.cantidad + ' × ' + i.producto.nombre));
      });
      art.appendChild(ul);
      var proximo = siguienteEstado(p.estado);
      if (proximo) {
        var btn = el('button', 'btn btn-primary', TEXTO_BOTON[p.estado]);
        btn.type = 'button';
        btn.addEventListener('click', function () {
          btn.disabled = true;
          avanzar(cliente, p.id, proximo).then(refrescar, function (e) {
            btn.disabled = false;
            mostrarAviso(e.message);
          });
        });
        art.appendChild(btn);
      }
      return art;
    }

    function refrescar() {
      return cargarCola(cliente).then(
        function (cola) {
          mostrarAviso('');
          lista.textContent = '';
          if (cola.length === 0) lista.appendChild(el('p', '', 'No hay pedidos en la cola.'));
          cola.forEach(function (p) { lista.appendChild(tarjeta(p)); });
        },
        function (e) { mostrarAviso(e.message); }, // la lista actual se conserva
      );
    }

    refrescar();
    setInterval(refrescar, INTERVALO_MS);
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.Barra = api;
    document.addEventListener('DOMContentLoaded', iniciar);
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();