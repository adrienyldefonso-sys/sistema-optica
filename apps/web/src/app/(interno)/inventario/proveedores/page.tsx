import { Panel, Tabla, Titulo } from "@/componentes/ui";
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
            {proveedores.map((proveedor) => (
              <tr key={proveedor.id}>
                <td className="font-medium">{proveedor.razonSocial}</td>
                <td className="tabular-nums">{proveedor.ruc}</td>
                <td>{proveedor.tipo === "LABORATORIO" ? "Laboratorio" : "Distribuidor"}</td>
                <td>{proveedor.contacto}</td>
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
