"use client";

import { useState } from "react";
import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";
import type { Preparacion } from "@/lib/facturacion";

export function FormularioEmision({
  accion,
  cliente,
  exigeDocumento,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  cliente: Preparacion["cliente"];
  exigeDocumento: boolean;
}) {
  const [tipo, setTipo] = useState("BOLETA");
  const inicial = cliente?.documento ?? (exigeDocumento ? "1" : "0");
  const [documento, setDocumento] = useState(inicial);
  const factura = tipo === "FACTURA";
  // Los datos del paciente solo sirven con su mismo documento, no con el RUC de una empresa.
  const conocido = !factura && cliente?.documento === documento ? cliente : null;
  const clave = `${tipo}-${documento}`;
  return (
    <Formulario accion={accion} enviar={factura ? "Emitir factura" : "Emitir boleta"}>
      {(valores) => {
        const escrito = `${valores.tipo}-${valores.documento || documento}` === clave;
        const valor = (campo: "numero" | "nombre") =>
          (escrito ? valores[campo] : undefined) ?? conocido?.[campo];
        return (
          <>
            <Seleccion
              etiqueta="Comprobante"
              name="tipo"
              opciones={[
                ["BOLETA", "Boleta"],
                ["FACTURA", "Factura: el cliente da su RUC"],
              ]}
              // Con `value`, el reinicio del formulario tras un error mostraría otra opción.
              defaultValue={valores.tipo || "BOLETA"}
              onChange={(e) => {
                setTipo(e.target.value);
                setDocumento(valores.documento || inicial);
              }}
            />
            {!factura && (
              <Seleccion
                etiqueta="Documento del cliente"
                name="documento"
                opciones={[
                  ...(exigeDocumento ? [] : [["0", "Sin documento"] as [string, string]]),
                  ["1", "DNI"],
                  ["4", "Carné de extranjería"],
                  ["7", "Pasaporte"],
                ]}
                defaultValue={valores.documento || inicial}
                onChange={(e) => setDocumento(e.target.value)}
              />
            )}
            {(factura || documento !== "0") && (
              <>
                <Campo
                  key={`numero-${clave}`}
                  etiqueta={factura ? "RUC" : "Número de documento"}
                  name="numero"
                  inputMode={factura || documento === "1" ? "numeric" : "text"}
                  maxLength={factura ? 11 : documento === "1" ? 8 : 12}
                  defaultValue={valor("numero")}
                  autoComplete="off"
                  required
                />
                <Campo
                  key={`nombre-${clave}`}
                  etiqueta={factura ? "Razón social" : "Nombre completo"}
                  name="nombre"
                  maxLength={160}
                  defaultValue={valor("nombre")}
                  autoComplete="off"
                  required
                />
              </>
            )}
            {factura && (
              <Campo
                etiqueta="Dirección fiscal"
                name="direccion"
                maxLength={200}
                defaultValue={valores.direccion}
                autoComplete="off"
                required
              />
            )}
            {exigeDocumento && !factura && (
              <p className="text-sm text-tenue">
                Una boleta de más de S/ 700 debe llevar el documento del cliente.
              </p>
            )}
          </>
        );
      }}
    </Formulario>
  );
}
