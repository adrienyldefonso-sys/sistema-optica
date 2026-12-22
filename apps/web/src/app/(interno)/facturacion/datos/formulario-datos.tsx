"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo } from "@/componentes/ui";
import type { DatosFiscales } from "@/lib/facturacion";
import type { Estado } from "@/lib/formularios";

export function FormularioDatos({
  accion,
  datos,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  datos: DatosFiscales | null;
}) {
  return (
    <Formulario accion={accion} enviar="Guardar">
      {(valores) => {
        const valor = (campo: keyof DatosFiscales) =>
          valores[campo] ?? datos?.[campo] ?? undefined;
        return (
          <>
            <Campo
              etiqueta="RUC"
              name="ruc"
              inputMode="numeric"
              pattern="[0-9]{11}"
              title="11 dígitos"
              maxLength={11}
              defaultValue={valor("ruc")}
              autoComplete="off"
              required
            />
            <Campo
              etiqueta="Razón social"
              ayuda="Tal como figura en la ficha RUC."
              name="razonSocial"
              maxLength={160}
              defaultValue={valor("razonSocial")}
              autoComplete="off"
              required
            />
            <Campo
              etiqueta="Nombre comercial (opcional)"
              name="nombreComercial"
              maxLength={160}
              defaultValue={valor("nombreComercial")}
              autoComplete="off"
            />
            <Campo
              etiqueta="Dirección fiscal"
              name="direccion"
              maxLength={200}
              defaultValue={valor("direccion")}
              autoComplete="off"
              required
            />
            <Campo
              etiqueta="Ubigeo"
              ayuda="Código de 6 dígitos del distrito. San Juan de Lurigancho es 150132."
              name="ubigeo"
              inputMode="numeric"
              pattern="[0-9]{6}"
              title="6 dígitos"
              maxLength={6}
              defaultValue={valor("ubigeo")}
              autoComplete="off"
              required
            />
          </>
        );
      }}
    </Formulario>
  );
}
