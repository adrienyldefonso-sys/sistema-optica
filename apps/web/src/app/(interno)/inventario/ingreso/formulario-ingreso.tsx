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
  conCompras,
  nombre,
  esferas,
  cilindros,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  proveedores: Proveedor[];
  /** Puede registrar compras con su proveedor y costo. */
  conCompras: boolean;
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
              etiqueta="De dónde vienen"
              name="proveedorId"
              opciones={[
                ["propia", "Fabricación propia"],
                ["inicial", "Inventario inicial"],
                ...proveedores.map((p): [string, string] => [p.id, `Compra a ${p.razonSocial}`]),
              ]}
              defaultValue={valores.proveedorId ?? "propia"}
              required
            />
            <Campo
              etiqueta={conCompras ? "Factura, boleta o guía" : "Referencia (opcional)"}
              ayuda={
                conCompras
                  ? "Obligatorio si es una compra."
                  : "Por ejemplo, el número de lote de fabricación."
              }
              name="documento"
              defaultValue={valores.documento}
              maxLength={60}
              autoComplete="off"
            />
            {conCompras && (
              <Campo
                etiqueta="Costo por unidad con IGV (S/)"
                ayuda="Obligatorio si es una compra. Vacío, entra al costo promedio. Si unas medidas costaron distinto, regístralas en otro ingreso."
                name="costoUnitario"
                type="number"
                step="0.01"
                min={0}
                max={100000}
                defaultValue={valores.costoUnitario}
              />
            )}
          </div>
          <p>
            Escribe cuántas unidades de <strong>{nombre}</strong> entran en cada medida; deja vacías
            las demás.
          </p>
          <RejillaCantidades esferas={esferas} cilindros={cilindros} valores={valores} />
          <p className="text-sm text-tenue">
            {conCompras ? (
              <>
                ¿Falta una medida? Amplía el rango en{" "}
                <Link href="/inventario/calidades" className={enlace}>
                  Calidades
                </Link>
                . ¿Falta un proveedor? Agrégalo en{" "}
                <Link href="/compras/proveedores" className={enlace}>
                  Proveedores
                </Link>
                .
              </>
            ) : (
              "¿Falta una medida? Pide al administrador que amplíe el rango de la calidad."
            )}
          </p>
        </>
      )}
    </Formulario>
  );
}
