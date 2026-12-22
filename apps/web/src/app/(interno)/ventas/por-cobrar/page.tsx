import Link from "next/link";
import { claseEnlace, Etiqueta, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { ESTADOS_ORDEN, nombreCompleto, type Persona } from "@/lib/clinica";
import { diaDe, fechaDia } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { numeroVenta, type Venta, type VentaEnLista } from "@/lib/ventas";

type Cuentas = {
  total: string;
  cuentas: {
    paciente: Persona | null;
    saldo: string;
    ventas: (VentaEnLista & { ordenes: Pick<Venta["ordenes"][number], "id" | "codigo" | "estado">[] })[];
  }[];
};

export default async function PorCobrar() {
  await exigirPermiso("ventas");
  const { total, cuentas } = await api<Cuentas>("/ventas/por-cobrar");
  return (
    <>
      <Titulo>Cuentas por cobrar</Titulo>
      {cuentas.length === 0 ? (
        <p className="text-tenue">Nadie tiene saldo pendiente.</p>
      ) : (
        <>
          <p className="mb-4">
            <strong className="text-2xl tabular-nums">{soles(total)}</strong> por cobrar a{" "}
            {cuentas.length} {cuentas.length === 1 ? "cliente" : "clientes"}
          </p>
          <Tabla columnas={["Cliente", "Debe", "Ventas"]}>
            {cuentas.map(({ paciente, saldo, ventas }) => (
              <tr key={paciente?.id ?? "mostrador"}>
                <td>
                  {paciente ? (
                    <>
                      <Link href={`/pacientes/${paciente.id}`} className={claseEnlace}>
                        {nombreCompleto(paciente)}
                      </Link>
                      {paciente.telefono && (
                        <a href={`tel:${paciente.telefono}`} className="block text-sm text-tenue">
                          {paciente.telefono}
                        </a>
                      )}
                    </>
                  ) : (
                    "Mostrador"
                  )}
                </td>
                <td className="font-medium whitespace-nowrap tabular-nums">{soles(saldo)}</td>
                <td>
                  <ul className="flex flex-col gap-2">
                    {ventas.map((v) => (
                      <li key={v.id}>
                        <Link href={`/ventas/${v.id}`} className={claseEnlace}>
                          {numeroVenta(v.numero)}
                        </Link>{" "}
                        del {fechaDia(diaDe(v.fecha))}, {soles(v.saldo)} de {soles(v.total)}{" "}
                        {v.ordenes.map((o) => (
                          <Etiqueta key={o.id} tono={o.estado === "LISTA" ? "exito" : "neutro"}>
                            {ESTADOS_ORDEN[o.estado]}
                          </Etiqueta>
                        ))}
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </Tabla>
        </>
      )}
    </>
  );
}
