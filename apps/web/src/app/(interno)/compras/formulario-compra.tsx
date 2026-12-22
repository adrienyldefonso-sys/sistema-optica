"use client";

import { Formulario } from "@/componentes/formulario";
import { AreaTexto, Campo, Seleccion } from "@/componentes/ui";
import type { Compra } from "@/lib/compras";
import type { Estado } from "@/lib/formularios";

export function FormularioCompra({
  accion,
  enviar,
  proveedores,
  compra,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  enviar: string;
  proveedores: [id: string, nombre: string][];
  compra?: Compra;
}) {
  return (
    <Formulario accion={accion} enviar={enviar} variante={compra && "secundario"}>
      {(valores) => (
        <>
          <Seleccion
            etiqueta="Proveedor"
            name="proveedorId"
            vacio="Elige un proveedor"
            opciones={proveedores}
            defaultValue={valores.proveedorId ?? compra?.proveedor.id ?? ""}
            required
          />
          <Campo
            etiqueta="Fecha en que debería llegar (opcional)"
            name="fechaEsperada"
            type="date"
            defaultValue={valores.fechaEsperada ?? compra?.fechaEsperada?.slice(0, 10)}
          />
          <AreaTexto
            etiqueta="Observaciones para el proveedor (opcional)"
            name="observaciones"
            maxLength={500}
            defaultValue={valores.observaciones ?? compra?.observaciones ?? ""}
          />
        </>
      )}
    </Formulario>
  );
}
