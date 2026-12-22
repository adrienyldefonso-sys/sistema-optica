"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";
import type { Proveedor } from "@/lib/lunas";

export function FormularioProveedor({
  accion,
  proveedor,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  proveedor?: Proveedor;
}) {
  return (
    <Formulario accion={accion} enviar={proveedor ? "Guardar cambios" : "Crear proveedor"}>
      {(valores) => {
        const valor = (campo: keyof Proveedor) =>
          valores[campo] ?? String(proveedor?.[campo] ?? "");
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
              name="razonSocial"
              defaultValue={valor("razonSocial")}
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
              defaultValue={valor("tipo") || "DISTRIBUIDOR"}
            />
            <Campo
              etiqueta="Persona de contacto (opcional)"
              name="contacto"
              defaultValue={valor("contacto")}
              maxLength={160}
              autoComplete="off"
            />
            <Campo
              etiqueta="Teléfono (opcional)"
              name="telefono"
              type="tel"
              defaultValue={valor("telefono")}
              maxLength={40}
              autoComplete="off"
            />
            <Campo
              etiqueta="Correo (opcional)"
              name="email"
              type="email"
              defaultValue={valor("email")}
              autoComplete="off"
            />
            <Campo
              etiqueta="Dirección (opcional)"
              name="direccion"
              defaultValue={valor("direccion")}
              maxLength={200}
              autoComplete="off"
            />
            {proveedor && (
              <Seleccion
                etiqueta="Estado"
                name="estado"
                opciones={[
                  ["activo", "Activo"],
                  ["inactivo", "Inactivo: no se le compra más"],
                ]}
                defaultValue={valores.estado ?? (proveedor.activo ? "activo" : "inactivo")}
              />
            )}
          </>
        );
      }}
    </Formulario>
  );
}
