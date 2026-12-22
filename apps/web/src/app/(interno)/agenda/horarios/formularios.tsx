"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo } from "@/componentes/ui";
import { aHora, DIAS_SEMANA, type HorarioDe } from "@/lib/agenda";
import type { Estado } from "@/lib/formularios";

type Accion = (estado: Estado, datos: FormData) => Promise<Estado>;

const claseHora =
  "min-h-11 w-full min-w-0 rounded-md border border-linea bg-white px-2 disabled:bg-lienzo disabled:text-tenue";

export function FormularioHorario({
  accion,
  horarios,
  editable,
}: {
  accion: Accion;
  horarios: HorarioDe["horarios"];
  editable: boolean;
}) {
  const campos = (valores: Record<string, string>) => (
    <div className="flex flex-col divide-y divide-linea">
      {DIAS_SEMANA.map(([dia, nombre]) => {
        const tramos = horarios.filter((h) => h.diaSemana === dia);
        return (
          <fieldset
            key={dia}
            disabled={!editable}
            className="grid items-center gap-x-6 gap-y-2 py-3 sm:grid-cols-[6rem_1fr_1fr]"
          >
            <legend className="sr-only">{nombre}</legend>
            <span aria-hidden className="font-medium">
              {nombre}
            </span>
            {[1, 2].map((tramo) => (
              <span key={tramo} className="flex items-center gap-2">
                {(["desde", "hasta"] as const).map((extremo, i) => {
                  const campo = `${extremo}-${dia}-${tramo}`;
                  const guardado = tramos[tramo - 1]?.[extremo];
                  return (
                    <span key={extremo} className="contents">
                      {i === 1 && <span className="text-tenue">a</span>}
                      <input
                        type="time"
                        name={campo}
                        aria-label={`${nombre}, ${tramo === 1 ? "primer" : "segundo"} turno, ${extremo}`}
                        className={claseHora}
                        defaultValue={
                          valores[campo] ?? (guardado === undefined ? "" : aHora(guardado))
                        }
                      />
                    </span>
                  );
                })}
              </span>
            ))}
          </fieldset>
        );
      })}
    </div>
  );
  if (!editable) return campos({});
  return (
    <Formulario accion={accion} enviar="Guardar horario">
      {(valores) => (
        <>
          <p className="text-sm text-tenue">
            Dos turnos por día, por ejemplo mañana y tarde. Deja en blanco lo que no corresponda.
          </p>
          {campos(valores)}
        </>
      )}
    </Formulario>
  );
}

export function FormularioBloqueo({ accion }: { accion: Accion }) {
  return (
    <Formulario accion={accion} enviar="Bloquear días" variante="secundario">
      {(valores) => (
        <>
          <Campo etiqueta="Desde" name="desde" type="date" defaultValue={valores.desde} required />
          <Campo
            etiqueta="Hasta (en blanco si es un solo día)"
            name="hasta"
            type="date"
            defaultValue={valores.hasta}
          />
          <Campo
            etiqueta="Motivo (opcional)"
            name="motivo"
            defaultValue={valores.motivo}
            maxLength={120}
          />
        </>
      )}
    </Formulario>
  );
}
