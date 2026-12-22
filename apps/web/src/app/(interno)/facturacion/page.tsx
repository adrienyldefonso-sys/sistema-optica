import { Paginacion } from "@/componentes/paginacion";
import { Boton, Campo, Seleccion, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { ESTADOS_COMPROBANTE, type Comprobante, type Modo } from "@/lib/facturacion";
import { leerBusqueda } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import { AvisoPrueba, TablaComprobantes } from "./partes";

export default async function Comprobantes({ searchParams }: PageProps<"/facturacion">) {
  const { texto, pagina, consulta } = await leerBusqueda(searchParams);
  const { estado: pedido } = await searchParams;
  await exigirPermiso("ventas");
  const estado = typeof pedido === "string" && pedido in ESTADOS_COMPROBANTE ? pedido : "";
  const ruta = (n: number) => `${consulta(n)}${estado && `&estado=${estado}`}`;
  const [{ registros, total, paginas }, { modo }] = await Promise.all([
    api<{ registros: Comprobante[]; total: number; paginas: number }>(
      `/comprobantes?${ruta(pagina)}`,
    ),
    api<{ modo: Modo }>("/comprobantes/datos-fiscales"),
  ]);
  return (
    <>
      <Titulo>Comprobantes</Titulo>
      {modo === "PRUEBA" && <AvisoPrueba />}
      <form role="search" className="mb-6 grid items-end gap-4 sm:grid-cols-[2fr_1fr_auto]">
        <Campo
          key={texto}
          etiqueta="Número, documento o nombre del cliente"
          name="buscar"
          type="search"
          placeholder="B001-15"
          defaultValue={texto}
          maxLength={100}
          autoComplete="off"
        />
        <Seleccion
          etiqueta="Estado"
          name="estado"
          vacio="Todos"
          opciones={Object.entries(ESTADOS_COMPROBANTE).map(([valor, e]) => [valor, e.nombre])}
          defaultValue={estado}
        />
        <Boton type="submit" variante="secundario">
          Buscar
        </Boton>
      </form>
      {registros.length === 0 ? (
        <p className="text-tenue">
          {texto || estado
            ? "Ningún comprobante coincide."
            : "Todavía no hay comprobantes. Emite el primero desde Por emitir."}
        </p>
      ) : (
        <>
          <TablaComprobantes comprobantes={registros} />
          <Paginacion
            {...{ pagina, paginas, total }}
            nombre={["comprobante", "comprobantes"]}
            irA={(n) => `/facturacion?${ruta(n)}`}
          />
        </>
      )}
    </>
  );
}
