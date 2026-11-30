import * as catalogo from '../services/catalogo.service';
import { NOTAS_ORIGEN } from '../catalogo';
import type { ProductoConPrecio, Variedad } from '../tipos';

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
      args: { filtro?: FiltroProductosGraphQL },
    ): Promise<ProductoConPrecio[]> => {
      const filtro = args.filtro ?? {};

      const productos = await catalogo.listar({
        tipo: filtro.tipo,
        variedad: filtro.origen,
        q: filtro.texto,
      });

      if (filtro.precioMax === undefined) {
        return productos;
      }

      return productos.filter(
        (producto) => producto.precio <= filtro.precioMax!,
      );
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