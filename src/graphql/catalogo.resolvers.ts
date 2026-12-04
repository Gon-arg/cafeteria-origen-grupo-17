import * as catalogo from '../services/catalogo.service';
import { NOTAS_ORIGEN } from '../catalogo';
import type { ProductoConPrecio, Variedad } from '../tipos';
import { normalizarLimit } from './limites';

interface FiltroProductosGraphQL {
  tipo?: string;
  origen?: string;
  texto?: string;
  precioMax?: number;
}

export const catalogoResolvers = {
  TipoProducto: {
    EXPRESO: 'espresso',
    FILTRADO: 'filtrado',
    PASTELERIA: 'pasteleria',
  },

  Query: {
    productos: async (
      _parent: unknown,
      args: { filtro?: FiltroProductosGraphQL; limit?: number | null },
    ): Promise<ProductoConPrecio[]> => {
      const filtro = args.filtro ?? {};
      const limit = normalizarLimit(args.limit);

      const productos = await catalogo.listar({
        tipo: filtro.tipo,
        variedad: filtro.origen,
        q: filtro.texto,
      });

      const filtrados =
        filtro.precioMax === undefined
          ? productos
          : productos.filter((producto) => producto.precio <= filtro.precioMax!);

      return filtrados.slice(0, limit);
    },

    producto: async (
      _parent: unknown,
      args: { id: string },
    ): Promise<ProductoConPrecio | null> => {
      return catalogo.obtener(args.id);
    },
  },

  Producto: {
    tamanio: (producto: ProductoConPrecio) => producto.tamano,

    gramosCafe: (producto: ProductoConPrecio) => producto.gramos,

    variedad: (producto: ProductoConPrecio) => {
      const nombre = producto.variedad as Variedad | null;

      if (!nombre) {
        return null;
      }

      return {
        nombre,
        descripcion: NOTAS_ORIGEN[nombre],
      };
    },
  },
};