"use client";

import { Formulario } from "@/componentes/formulario";
import { AreaTexto, Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";

export type ValoresCita = {
  optometristaId?: string;
  dia: string;
  hora?: string;
  duracion: number;
  nombre?: string;
  telefono?: string;
  email?: string | null;
  motivo?: string | null;
  notas?: string | null;
};

export function FormularioCita({
  accion,
  optometristas,
  inicial,
  enviar,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  optometristas: { id: string; nombre: string }[];
  inicial: ValoresCita;
  enviar: string;
}) {
  const duraciones = [...new Set([15, 20, 30, 45, 60, inicial.duracion])].sort((a, b) => a - b);
  return (
    <Formulario accion={accion} enviar={enviar}>
      {(v) => (
        <>
          <Seleccion
            etiqueta="Optometrista"
            name="optometristaId"
            opciones={optometristas.map((o) => [o.id, o.nombre])}
            defaultValue={v.optometristaId ?? inicial.optometristaId}
            required
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo
              etiqueta="Día"
              name="dia"
              type="date"
              defaultValue={v.dia ?? inicial.dia}
              required
            />
            <Campo
              etiqueta="Hora"
              name="hora"
              type="time"
              defaultValue={v.hora ?? inicial.hora}
              required
            />
            <Seleccion
              etiqueta="Duración"
              name="duracion"
              opciones={duraciones.map((d) => [String(d), `${d} minutos`])}
              defaultValue={v.duracion ?? String(inicial.duracion)}
            />
          </div>
          <Campo
            etiqueta="Nombre y apellido"
            name="nombre"
            defaultValue={v.nombre ?? inicial.nombre}
            minLength={3}
            maxLength={160}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta="Teléfono"
              name="telefono"
              type="tel"
              defaultValue={v.telefono ?? inicial.telefono}
              required
            />
            <Campo
              etiqueta="Correo (opcional)"
              name="email"
              type="email"
              defaultValue={v.email ?? inicial.email ?? ""}
            />
          </div>
          <Campo
            etiqueta="Motivo (opcional)"
            name="motivo"
            defaultValue={v.motivo ?? inicial.motivo ?? ""}
            maxLength={300}
          />
          <AreaTexto
            etiqueta="Notas internas (opcional)"
            name="notas"
            defaultValue={v.notas ?? inicial.notas ?? ""}
            maxLength={500}
          />
        </>
      )}
    </Formulario>
  );
}
