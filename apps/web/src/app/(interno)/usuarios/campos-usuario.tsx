"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";
import { ROLES, type Sede, type Usuario } from "@/lib/tipos";

/** Alta (sin `usuario`) y edición comparten los mismos campos. */
export function FormularioUsuario({
  accion,
  sedes,
  usuario,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  sedes: Sede[];
  usuario?: Usuario;
}) {
  const disponibles = sedes.filter((s) => s.activa || s.id === usuario?.sedeId);
  const sedeInicial =
    usuario?.sedeId ?? (disponibles.length === 1 ? disponibles[0].id : undefined);
  return (
    <Formulario accion={accion} enviar={usuario ? "Guardar cambios" : "Crear usuario"}>
      {(valores) => (
        <>
          <Campo
            etiqueta="Nombre completo"
            name="nombre"
            defaultValue={valores.nombre ?? usuario?.nombre}
            minLength={2}
            maxLength={120}
            autoComplete="off"
            required
          />
          <Campo
            etiqueta="Correo"
            name="email"
            type="email"
            defaultValue={valores.email ?? usuario?.email}
            autoComplete="off"
            required
          />
          <Seleccion
            etiqueta="Rol"
            name="rol"
            opciones={Object.entries(ROLES)}
            vacio={usuario ? undefined : "Elige un rol"}
            defaultValue={valores.rol ?? usuario?.rol ?? ""}
            required
          />
          <Seleccion
            etiqueta="Sede"
            name="sedeId"
            opciones={disponibles.map((s) => [s.id, s.nombre])}
            vacio={sedeInicial ? undefined : "Elige una sede"}
            defaultValue={valores.sedeId ?? sedeInicial ?? ""}
            required
          />
          {usuario ? (
            <Seleccion
              etiqueta="Estado"
              name="estado"
              opciones={[
                ["activo", "Activo"],
                ["inactivo", "Inactivo (no puede entrar)"],
              ]}
              defaultValue={valores.estado ?? (usuario.activo ? "activo" : "inactivo")}
            />
          ) : (
            <CampoPasswordTemporal />
          )}
        </>
      )}
    </Formulario>
  );
}

export function CampoPasswordTemporal() {
  return (
    <Campo
      etiqueta="Contraseña temporal"
      ayuda="Mínimo 10 caracteres. La persona elegirá la suya al entrar."
      name="password"
      type="text"
      autoComplete="off"
      minLength={10}
      maxLength={128}
      required
    />
  );
}
