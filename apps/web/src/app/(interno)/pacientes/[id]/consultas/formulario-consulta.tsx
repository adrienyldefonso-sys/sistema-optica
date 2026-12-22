"use client";

import { Formulario } from "@/componentes/formulario";
import { AreaTexto, Campo } from "@/componentes/ui";
import type { Consulta } from "@/lib/clinica";
import { guardarConsulta } from "../../acciones";

/** Alta (sin `consulta`) y edición. */
export function FormularioConsulta({
  pacienteId,
  consulta,
}: {
  pacienteId: string;
  consulta?: Consulta;
}) {
  const { od, oi } = consulta?.agudezaVisual ?? {};
  const agudezas = [
    ["odSin", "OD sin corrección", od?.sinCorreccion],
    ["odCon", "OD con corrección", od?.conCorreccion],
    ["oiSin", "OI sin corrección", oi?.sinCorreccion],
    ["oiCon", "OI con corrección", oi?.conCorreccion],
  ] as const;
  return (
    <Formulario
      accion={guardarConsulta.bind(null, pacienteId, consulta?.id ?? null)}
      enviar={consulta ? "Guardar cambios" : "Guardar consulta"}
    >
      {(valores) => (
        <>
          <AreaTexto
            etiqueta="Motivo de la consulta"
            name="motivo"
            rows={2}
            defaultValue={valores.motivo ?? consulta?.motivo}
            minLength={3}
            maxLength={500}
            required
          />
          <fieldset>
            <legend className="mb-3 font-medium">Agudeza visual</legend>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {agudezas.map(([campo, etiqueta, actual]) => (
                <Campo
                  key={campo}
                  etiqueta={etiqueta}
                  name={campo}
                  placeholder="20/20"
                  defaultValue={valores[campo] ?? actual ?? ""}
                  maxLength={20}
                  autoComplete="off"
                />
              ))}
            </div>
          </fieldset>
          <AreaTexto
            etiqueta="Examen"
            name="examen"
            rows={5}
            defaultValue={valores.examen ?? consulta?.examen ?? ""}
            maxLength={4000}
          />
          <AreaTexto
            etiqueta="Diagnóstico"
            name="diagnostico"
            defaultValue={valores.diagnostico ?? consulta?.diagnostico ?? ""}
            maxLength={2000}
          />
        </>
      )}
    </Formulario>
  );
}
