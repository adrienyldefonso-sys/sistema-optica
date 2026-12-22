import Link from "next/link";
import { claseEnlace, Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { Proveedor } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { crearCompra } from "../acciones";
import { FormularioCompra } from "../formulario-compra";

export default async function NuevaCompra() {
  await exigirPermiso("compras", "gestionar");
  const proveedores = (await api<Proveedor[]>("/proveedores")).filter((p) => p.activo);
  return (
    <>
      <Titulo>Nueva orden de compra</Titulo>
      {proveedores.length === 0 ? (
        <p>
          Primero registra a quién le compras en{" "}
          <Link href="/compras/proveedores" className={claseEnlace}>
            Proveedores
          </Link>
          .
        </p>
      ) : (
        <div className="max-w-lg">
          <Panel>
            <FormularioCompra
              accion={crearCompra}
              enviar="Continuar y elegir las lunas"
              proveedores={proveedores.map((p) => [p.id, p.razonSocial])}
            />
          </Panel>
        </div>
      )}
    </>
  );
}
