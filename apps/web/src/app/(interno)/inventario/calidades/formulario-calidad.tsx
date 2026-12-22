"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";
import { dioptria, type Calidad } from "@/lib/lunas";

export function FormularioCalidad({
  accion,
  calidad,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  calidad?: Calidad;
}) {
  return (
    <Formulario
      accion={accion}
      enviar={calidad ? "Guardar cambios" : "Crear calidad"}
      variante={calidad ? "secundario" : "primario"}
    >
      {(valores) => (
        <>
          <Campo
            etiqueta="Nombre"
            name="nombre"
            defaultValue={valores.nombre ?? calidad?.nombre}
            minLength={2}
            maxLength={80}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta="Material (opcional)"
              name="material"
              defaultValue={valores.material ?? calidad?.material ?? ""}
              maxLength={80}
            />
            <Campo
              etiqueta="Índice (opcional)"
              name="indice"
              type="number"
              step="0.01"
              min={1.4}
              max={2}
              placeholder="1.56"
              defaultValue={valores.indice ?? calidad?.indice ?? ""}
            />
          </div>
          <Campo
            etiqueta="Tratamientos"
            ayuda="Separados por comas."
            name="tratamientos"
            defaultValue={valores.tratamientos ?? calidad?.tratamientos.join(", ")}
          />
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Medidas que se manejan en stock</legend>
            <div className="grid grid-cols-3 gap-4">
              <Campo
                etiqueta="Esfera mín."
                name="esferaMin"
                type="number"
                step="0.25"
                min={-15}
                max={0}
                defaultValue={valores.esferaMin ?? dioptria(calidad?.esferaMin ?? -4)}
                required
              />
              <Campo
                etiqueta="Esfera máx."
                name="esferaMax"
                type="number"
                step="0.25"
                min={0}
                max={15}
                defaultValue={valores.esferaMax ?? Number(calidad?.esferaMax ?? 4).toFixed(2)}
                required
              />
              <Campo
                etiqueta="Cilindro hasta"
                name="cilindroMin"
                type="number"
                step="0.25"
                min={-6}
                max={0}
                defaultValue={valores.cilindroMin ?? dioptria(calidad?.cilindroMin ?? -2)}
                required
              />
            </div>
          </fieldset>
          {calidad && (
            <Seleccion
              etiqueta="Estado"
              name="estado"
              opciones={[
                ["activa", "Activa"],
                ["inactiva", "Inactiva (no recibe ingresos)"],
              ]}
              defaultValue={valores.estado ?? (calidad.activa ? "activa" : "inactiva")}
            />
          )}
        </>
      )}
    </Formulario>
  );
}
