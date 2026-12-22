import Link from "next/link";
import { Buscador, claseEnlace, Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import {
  documento,
  nombreCompleto,
  resumenOjo,
  TIPOS_VISION,
  type Historial,
  type PacienteEnLista,
} from "@/lib/clinica";
import { fechaDia } from "@/lib/fechas";
import { leerBusqueda, noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import type { OpcionesLunas, Precios } from "@/lib/ventas";
import { obtenerHistorial, obtenerPaciente } from "../../pacientes/datos";
import { FormularioVenta } from "../formulario-venta";

const texto = (valor: string | string[] | undefined) =>
  typeof valor === "string" && valor ? valor : null;

export default async function NuevaVenta({ searchParams }: PageProps<"/ventas/nueva">) {
  const parametros = await searchParams;
  const usuario = await exigirPermiso("ventas", "gestionar");
  const recetaId = texto(parametros.recetaId);
  const [opciones, { servicios, limites }] = await Promise.all([
    recetaId
      ? api<OpcionesLunas>(
          `/ventas/opciones-lunas?${new URLSearchParams({ recetaId })}`,
        ).catch(noEncontrado)
      : null,
    api<Precios>("/precios"),
  ]);
  const pacienteId = opciones?.paciente.id ?? texto(parametros.pacienteId);
  const paciente =
    opciones?.paciente ?? (pacienteId ? await obtenerPaciente(pacienteId) : null);
  return (
    <>
      <Titulo>Nueva venta</Titulo>
      <div className="mb-6">
        {paciente ? (
          <Panel>
            <p>
              <Link href={`/pacientes/${paciente.id}`} className={claseEnlace}>
                {nombreCompleto(paciente)}
              </Link>
              , {documento(paciente)}.{" "}
              <Link href="/ventas/nueva" className={claseEnlace}>
                Cambiar de paciente
              </Link>
            </p>
            {!recetaId && <Recetas pacienteId={paciente.id} />}
          </Panel>
        ) : (
          <BuscarPaciente searchParams={searchParams} />
        )}
      </div>
      <FormularioVenta
        key={recetaId ?? pacienteId}
        ventaId={null}
        pacienteId={pacienteId}
        recetaId={recetaId}
        opciones={opciones}
        servicios={servicios.filter((s) => s.activo)}
        limiteDescuento={Number(limites.find((l) => l.rol === usuario.rol)?.porcentaje ?? 0)}
        inicial={{
          calidadId: "",
          ojos: ["OD", "OI"],
          precioUnitario: "",
          articulos: [],
          servicios: [],
          descuento: "",
          monturaPropia: "",
          observaciones: "",
        }}
      />
    </>
  );
}

/** Para vender lunas hace falta elegir de qué receta son. */
async function Recetas({ pacienteId }: { pacienteId: string }) {
  const { recetas }: Historial = await obtenerHistorial(pacienteId);
  if (recetas.length === 0) {
    return (
      <p className="mt-3 text-tenue">
        No tiene recetas: para venderle lunas, el optometrista registra una primero.
      </p>
    );
  }
  return (
    <>
      <p className="mt-3 mb-1">¿Lleva lunas? Elige su receta:</p>
      <ul className="flex flex-col gap-1">
        {recetas.slice(0, 5).map((r) => (
          <li key={r.id} className="tabular-nums">
            <Link href={`/ventas/nueva?recetaId=${r.id}`} className={claseEnlace}>
              {fechaDia(r.fecha)}
            </Link>{" "}
            {TIPOS_VISION[r.tipoVision]}, OD {resumenOjo(r, "od")}, OI {resumenOjo(r, "oi")}
          </li>
        ))}
      </ul>
    </>
  );
}

async function BuscarPaciente({
  searchParams,
}: Pick<PageProps<"/ventas/nueva">, "searchParams">) {
  const { texto: buscar, consulta } = await leerBusqueda(searchParams);
  const { pacientes } = buscar
    ? await api<{ pacientes: PacienteEnLista[] }>(`/pacientes?${consulta(1)}`)
    : { pacientes: [] };
  return (
    <Panel titulo="Paciente">
      <Buscador etiqueta="Documento, nombre o teléfono" valor={buscar} />
      {pacientes.length > 0 && (
        <ul className="mb-3 flex flex-col gap-1">
          {pacientes.slice(0, 8).map((p) => (
            <li key={p.id}>
              <Link href={`/ventas/nueva?pacienteId=${p.id}`} className={claseEnlace}>
                {nombreCompleto(p)}
              </Link>
              , {documento(p)}
            </li>
          ))}
        </ul>
      )}
      {buscar && pacientes.length === 0 && (
        <p className="mb-3">
          Nadie coincide con «{buscar}».{" "}
          <Link href="/pacientes/nuevo" className={claseEnlace}>
            Registrar paciente
          </Link>
        </p>
      )}
      <p className="text-sm text-tenue">
        Para vender solo un accesorio o una montura no hace falta elegir paciente.
      </p>
    </Panel>
  );
}
