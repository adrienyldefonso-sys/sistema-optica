"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo } from "@/componentes/ui";
import { iniciarSesion } from "./acciones";

export function FormularioLogin({ volver }: { volver?: string }) {
  return (
    <Formulario accion={iniciarSesion} enviar="Iniciar sesión">
      {(valores) => (
        <>
          <input type="hidden" name="volver" value={volver ?? ""} />
          <Campo
            etiqueta="Correo"
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={valores.email}
            required
          />
          <Campo
            etiqueta="Contraseña"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </>
      )}
    </Formulario>
  );
}
