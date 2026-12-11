/** Forma que exponen los resolvers para el tipo Resena del esquema GraphQL. */
export interface ResenaGraphQL {
  id: string;
  autor: string;
  texto: string;
  puntaje: number;
  creadaEn: string;
}
