import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/** Piezas básicas. Alto mínimo de 44 px para usarse en pantalla táctil (RNF-10). */
const control =
  "min-h-11 w-full rounded-md border border-linea bg-white px-3 text-base disabled:bg-lienzo disabled:text-tenue";

const variantes = {
  primario: "bg-marca text-white hover:bg-marca-fuerte",
  secundario: "border border-linea bg-white text-tinta hover:bg-marca-suave",
};

export function claseBoton(variante: keyof typeof variantes = "primario") {
  return `inline-flex min-h-11 items-center justify-center rounded-md px-4 font-medium transition-colors disabled:opacity-60 ${variantes[variante]}`;
}

export function Boton({
  variante,
  className = "",
  ...props
}: ComponentProps<"button"> & { variante?: keyof typeof variantes }) {
  return <button className={`${claseBoton(variante)} ${className}`} {...props} />;
}

export function Campo({
  etiqueta,
  ayuda,
  ...props
}: ComponentProps<"input"> & { etiqueta: string; ayuda?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{etiqueta}</span>
      <input className={control} {...props} />
      {ayuda && <span className="text-sm text-tenue">{ayuda}</span>}
    </label>
  );
}

export function AreaTexto({
  etiqueta,
  ayuda,
  ...props
}: ComponentProps<"textarea"> & { etiqueta: string; ayuda?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{etiqueta}</span>
      <textarea className={`${control} py-2.5`} rows={3} {...props} />
      {ayuda && <span className="text-sm text-tenue">{ayuda}</span>}
    </label>
  );
}

export function Casilla({
  etiqueta,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { etiqueta: ReactNode }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" className="size-5 shrink-0 accent-marca" {...props} />
      <span>{etiqueta}</span>
    </label>
  );
}

export function Seleccion({
  etiqueta,
  opciones,
  vacio,
  defaultValue,
  ...props
}: ComponentProps<"select"> & {
  etiqueta: string;
  opciones: [valor: string, texto: string][];
  vacio?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{etiqueta}</span>
      {/* La clave hace que React respete defaultValue al reiniciar el formulario. */}
      <select
        key={String(defaultValue)}
        className={control}
        defaultValue={defaultValue}
        {...props}
      >
        {vacio !== undefined && <option value="">{vacio}</option>}
        {opciones.map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Aviso({ tipo, children }: { tipo: "error" | "exito"; children: ReactNode }) {
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={`rounded-md px-3 py-2.5 text-sm ${
        tipo === "error" ? "bg-error-suave text-error" : "bg-exito-suave text-exito"
      }`}
    >
      {children}
    </p>
  );
}

export function Etiqueta({
  tono = "neutro",
  children,
}: {
  tono?: "neutro" | "error" | "exito";
  children: ReactNode;
}) {
  const tonos = {
    neutro: "bg-lienzo text-tenue",
    error: "bg-error-suave text-error",
    exito: "bg-exito-suave text-exito",
  };
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-sm whitespace-nowrap ${tonos[tono]}`}>
      {children}
    </span>
  );
}

export function Titulo({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
      {accion}
    </header>
  );
}

export function Panel({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-linea bg-white p-5">
      {titulo && <h2 className="mb-4 text-lg font-semibold">{titulo}</h2>}
      {children}
    </section>
  );
}

export function Tabla({ columnas, children }: { columnas: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-linea bg-white">
      <table className="w-full text-left">
        <thead className="border-b border-linea text-sm text-tenue">
          <tr>
            {columnas.map((columna) => (
              <th key={columna} className="px-4 py-3 font-medium">
                {columna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-linea [&_td]:px-4 [&_td]:py-3 [&_td]:align-top">
          {children}
        </tbody>
      </table>
    </div>
  );
}

/** Buscador por GET: la búsqueda queda en la dirección y se puede compartir o recargar. */
export function Buscador({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <form role="search" className="mb-6 flex items-end gap-3">
      <div className="max-w-md flex-1">
        <Campo
          key={valor}
          etiqueta={etiqueta}
          name="buscar"
          type="search"
          defaultValue={valor}
          maxLength={100}
          autoComplete="off"
        />
      </div>
      <Boton type="submit" variante="secundario">
        Buscar
      </Boton>
    </form>
  );
}

export function Paginas({
  pagina,
  paginas,
  total,
  nombre,
  irA,
}: {
  pagina: number;
  paginas: number;
  total: number;
  nombre: [singular: string, plural: string];
  irA: (pagina: number) => string;
}) {
  return (
    <nav aria-label="Páginas" className="mt-4 flex flex-wrap items-center gap-4">
      {pagina > 1 && (
        <Link href={irA(pagina - 1)} className={claseBoton("secundario")}>
          Anterior
        </Link>
      )}
      <span className="text-sm text-tenue">
        {total} {nombre[total === 1 ? 0 : 1]}
        {paginas > 1 && `, página ${pagina} de ${paginas}`}
      </span>
      {pagina < paginas && (
        <Link href={irA(pagina + 1)} className={claseBoton("secundario")}>
          Siguiente
        </Link>
      )}
    </nav>
  );
}

export const claseEnlace = "font-medium text-marca underline underline-offset-4";
