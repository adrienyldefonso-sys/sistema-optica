"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import { CATEGORIAS_ARCHIVO } from "@/lib/clinica";
import { subirArchivo } from "../acciones";

const MAXIMO = 8 * 1024 * 1024;

export function SubirArchivo({
  pacienteId,
  esClinico,
}: {
  pacienteId: string;
  esClinico: boolean;
}) {
  return (
    <Formulario accion={subirArchivo.bind(null, pacienteId)} enviar="Adjuntar">
      {(valores) => (
        <>
          {esClinico ? (
            <Seleccion
              etiqueta="Qué es"
              name="categoria"
              opciones={Object.entries(CATEGORIAS_ARCHIVO)}
              defaultValue={valores.categoria ?? "EXAMEN"}
            />
          ) : (
            <input type="hidden" name="categoria" value="CONSENTIMIENTO" />
          )}
          <Campo
            etiqueta="Archivo"
            ayuda="PDF, JPG, PNG o WebP, hasta 8 MB"
            name="archivo"
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="min-h-11 w-full text-sm file:mr-3 file:min-h-11 file:rounded-md file:border-0 file:bg-marca-suave file:px-3 file:text-marca"
            onChange={({ target }) =>
              target.setCustomValidity(
                (target.files?.[0]?.size ?? 0) > MAXIMO ? "El archivo pesa más de 8 MB." : "",
              )
            }
            required
          />
        </>
      )}
    </Formulario>
  );
}
