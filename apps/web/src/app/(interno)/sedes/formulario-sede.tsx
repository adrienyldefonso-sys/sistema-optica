"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";
import type { Sede } from "@/lib/tipos";

export function FormularioSede({
  accion,
  sede,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  sede?: Sede;
}) {
  return (
    <Formulario
      accion={accion}
      enviar={sede ? "Guardar cambios" : "Crear sede"}
      variante={sede ? "secundario" : "primario"}
    >
      {(valores) => (
        <>
          <Campo
            etiqueta="Nombre"
            name="nombre"
            defaultValue={valores.nombre ?? sede?.nombre}
            minLength={2}
            maxLength={120}
            required
          />
          <Campo
            etiqueta="Dirección (opcional)"
            name="direccion"
            defaultValue={valores.direccion ?? sede?.direccion ?? ""}
            maxLength={200}
          />
          {sede && (
            <Seleccion
              etiqueta="Estado"
              name="estado"
              opciones={[
                ["activa", "Activa"],
                ["inactiva", "Inactiva"],
              ]}
              defaultValue={valores.estado ?? (sede.activa ? "activa" : "inactiva")}
            />
          )}
        </>
      )}
    </Formulario>
  );
}
