"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";

export function FormularioProveedor({
  accion,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
}) {
  return (
    <Formulario accion={accion} enviar="Crear proveedor">
      {(valores) => (
        <>
          <Campo
            etiqueta="RUC"
            name="ruc"
            inputMode="numeric"
            pattern="[0-9]{11}"
            title="11 dígitos"
            maxLength={11}
            defaultValue={valores.ruc}
            autoComplete="off"
            required
          />
          <Campo
            etiqueta="Razón social"
            name="razonSocial"
            defaultValue={valores.razonSocial}
            minLength={2}
            maxLength={160}
            autoComplete="off"
            required
          />
          <Seleccion
            etiqueta="Tipo"
            name="tipo"
            opciones={[
              ["DISTRIBUIDOR", "Distribuidor"],
              ["LABORATORIO", "Laboratorio"],
            ]}
            defaultValue={valores.tipo ?? "DISTRIBUIDOR"}
          />
          <Campo
            etiqueta="Contacto (opcional)"
            name="contacto"
            placeholder="Nombre, teléfono o correo"
            defaultValue={valores.contacto}
            maxLength={160}
          />
        </>
      )}
    </Formulario>
  );
}
