"use client";

import Link from "next/link";
import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";
import type { Proveedor } from "@/lib/lunas";
import { RejillaCantidades } from "../rejilla";

const enlace = "text-marca underline underline-offset-4";

export function FormularioIngreso({
  accion,
  proveedores,
  nombre,
  esferas,
  cilindros,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  proveedores: Proveedor[];
  nombre: string;
  esferas: number[];
  cilindros: number[];
}) {
  return (
    <Formulario accion={accion} enviar="Registrar ingreso">
      {(valores) => (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Seleccion
              etiqueta="Proveedor"
              name="proveedorId"
              vacio="Elige un proveedor"
              opciones={[
                ...proveedores.map((p): [string, string] => [p.id, p.razonSocial]),
                ["inicial", "Ninguno: es el inventario inicial"],
              ]}
              defaultValue={valores.proveedorId ?? ""}
              required
            />
            <Campo
              etiqueta="Factura, boleta o guía"
              ayuda="Obligatorio si hay proveedor."
              name="documento"
              defaultValue={valores.documento}
              maxLength={60}
              autoComplete="off"
            />
            <Campo
              etiqueta="Costo por unidad con IGV (S/)"
              ayuda="Si unas medidas costaron distinto, regístralas en otro ingreso."
              name="costoUnitario"
              type="number"
              step="0.01"
              min={0}
              max={100000}
              defaultValue={valores.costoUnitario}
              required
            />
          </div>
          <p>
            Escribe cuántas unidades de <strong>{nombre}</strong> llegaron en cada medida; deja
            vacías las demás.
          </p>
          <RejillaCantidades esferas={esferas} cilindros={cilindros} valores={valores} />
          <p className="text-sm text-tenue">
            ¿Falta una medida? Amplía el rango en{" "}
            <Link href="/inventario/calidades" className={enlace}>
              Calidades
            </Link>
            . ¿Falta un proveedor? Agrégalo en{" "}
            <Link href="/compras/proveedores" className={enlace}>
              Proveedores
            </Link>
            .
          </p>
        </>
      )}
    </Formulario>
  );
}
