/** Formas y textos de monturas, accesorios y lentes de contacto (apps/api: articulos). */
export const TIPOS_ARTICULO = {
  MONTURA: "Montura",
  ACCESORIO: "Accesorio",
  LENTE_CONTACTO: "Lentes de contacto",
} as const;
export type TipoArticulo = keyof typeof TIPOS_ARTICULO;

export type Articulo = {
  id: string;
  tipo: TipoArticulo;
  marca: string;
  modelo: string;
  color: string | null;
  material: string | null;
  talla: string | null;
  graduacion: string | null;
  codigoBarras: string;
  porLote: boolean;
  stock: number;
  stockMinimo: number;
  precio: string;
  activo: boolean;
  costoPromedio?: string;
};

export type Lote = { id: string; codigo: string; vence: string; stock: number };
export type ArticuloDetalle = Articulo & { lotes: Lote[] };
export type PaginaArticulos = { articulos: Articulo[]; total: number; paginas: number };

export const nombreArticulo = (a: Pick<Articulo, "marca" | "modelo">) => `${a.marca} ${a.modelo}`;
export const rasgos = (a: Articulo) =>
  [a.color, a.material, a.talla, a.graduacion].filter(Boolean).join(" · ");
