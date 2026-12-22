"use client";

import { Formulario } from "@/componentes/formulario";
import { AreaTexto, Casilla } from "@/componentes/ui";
import { ANTECEDENTES_TEXTO, CONDICIONES, type Paciente } from "@/lib/clinica";
import { guardarAntecedentes } from "../../acciones";

type Condicion = keyof typeof CONDICIONES;
type Texto = keyof typeof ANTECEDENTES_TEXTO;

export function FormularioAntecedentes({
  paciente: { id, antecedentes },
}: {
  paciente: Paciente;
}) {
  return (
    <Formulario accion={guardarAntecedentes.bind(null, id)} enviar="Guardar antecedentes">
      {(valores) => (
        <>
          <div className="grid sm:grid-cols-2">
            {(Object.entries(CONDICIONES) as [Condicion, string][]).map(([campo, etiqueta]) => (
              <Casilla
                key={campo}
                etiqueta={etiqueta}
                name={campo}
                defaultChecked={
                  valores[campo] === undefined
                    ? antecedentes?.[campo]
                    : valores[campo] === "on"
                }
              />
            ))}
          </div>
          {(Object.entries(ANTECEDENTES_TEXTO) as [Texto, string][]).map(([campo, etiqueta]) => (
            <AreaTexto
              key={campo}
              etiqueta={etiqueta}
              name={campo}
              rows={2}
              maxLength={campo === "otros" ? 1000 : 500}
              defaultValue={valores[campo] ?? antecedentes?.[campo] ?? ""}
            />
          ))}
        </>
      )}
    </Formulario>
  );
}
