import Link from "next/link";
import { claseEnlace, Etiqueta, Panel, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { Proveedor } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { crearProveedor } from "../acciones";
import { FormularioProveedor } from "./formulario-proveedor";

export default async function Proveedores() {
  await exigirPermiso("compras", "gestionar");
  const proveedores = await api<Proveedor[]>("/proveedores");
  return (
    <>
      <Titulo>Proveedores</Titulo>
      {proveedores.length > 0 && (
        <div className="mb-6">
          <Tabla columnas={["Razón social", "RUC", "Tipo", "Contacto"]}>
            {proveedores.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/compras/proveedores/${p.id}`} className={claseEnlace}>
                    {p.razonSocial}
                  </Link>{" "}
                  {!p.activo && <Etiqueta>Inactivo</Etiqueta>}
                </td>
                <td className="tabular-nums">{p.ruc}</td>
                <td>{p.tipo === "LABORATORIO" ? "Laboratorio" : "Distribuidor"}</td>
                <td>{[p.contacto, p.telefono, p.email].filter(Boolean).join(" · ")}</td>
              </tr>
            ))}
          </Tabla>
        </div>
      )}
      <div className="max-w-md">
        <Panel titulo="Nuevo proveedor">
          <FormularioProveedor accion={crearProveedor} />
        </Panel>
      </div>
    </>
  );
}
