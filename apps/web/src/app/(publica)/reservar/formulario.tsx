"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Aviso, Boton, Campo, Casilla, claseEnlace } from "@/componentes/ui";
import { diaLargo, horaDe } from "@/lib/fechas";
import { reservarCita } from "./acciones";

export type Disponibilidad = { dia: string; horas: string[] }[];

const PRIMEROS_DIAS = 6;

const claseOpcion =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-linea bg-white px-3 text-center hover:border-marca has-checked:border-marca has-checked:bg-marca has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-marca";

export function FormularioReserva({ dias }: { dias: Disponibilidad }) {
  const [estado, ejecutar, pendiente] = useActionState(reservarCita, {});
  const [elegido, setDia] = useState(dias[0].dia);
  const [hora, setHora] = useState("");
  // Si las horas cambiaron, lo elegido puede ya no existir.
  const dia = dias.find((d) => d.dia === elegido) ?? dias[0];
  const [todos, setTodos] = useState(false);
  const visibles = todos ? dias : dias.slice(0, PRIMEROS_DIAS);
  const v = estado.valores ?? {};

  if (estado.exito) {
    return (
      <div className="rounded-lg bg-marca p-8 text-white" role="status">
        <h2 className="mb-3 text-2xl font-semibold">Ya casi está</h2>
        <p className="text-lg">{estado.exito}</p>
      </div>
    );
  }
  return (
    <form action={ejecutar} className="flex flex-col gap-8">
      <fieldset>
        <legend className="mb-3 text-lg font-semibold">Día</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {visibles.map((d) => (
            <label key={d.dia} className={claseOpcion}>
              <input
                type="radio"
                name="dia"
                value={d.dia}
                checked={d.dia === dia.dia}
                onChange={() => {
                  setDia(d.dia);
                  setHora("");
                }}
                className="sr-only"
              />
              <span className="first-letter:uppercase">{diaLargo(d.dia)}</span>
            </label>
          ))}
        </div>
        {visibles.length < dias.length && (
          <Boton
            type="button"
            variante="secundario"
            onClick={() => setTodos(true)}
            className="mt-3"
          >
            Ver más días
          </Boton>
        )}
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-lg font-semibold">Hora</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {dia.horas.map((h) => (
            <label key={h} className={claseOpcion}>
              <input
                type="radio"
                name="inicio"
                value={h}
                checked={h === hora}
                onChange={() => setHora(h)}
                required
                className="sr-only"
              />
              {horaDe(h)}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-lg font-semibold">Tus datos</legend>
        <Campo
          etiqueta="Nombre y apellido"
          name="nombre"
          autoComplete="name"
          defaultValue={v.nombre}
          minLength={3}
          maxLength={160}
          required
        />
        <Campo
          etiqueta="Celular"
          name="telefono"
          type="tel"
          autoComplete="tel"
          defaultValue={v.telefono}
          required
        />
        <Campo
          etiqueta="Correo (opcional)"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={v.email}
        />
        <Campo
          etiqueta="¿Qué necesitas? (opcional)"
          name="motivo"
          ayuda="Por ejemplo: medirme la vista, renovar mis lentes."
          defaultValue={v.motivo}
          maxLength={300}
        />
        <Casilla
          key={v.consentimiento}
          name="consentimiento"
          defaultChecked={v.consentimiento === "on"}
          required
          etiqueta={
            <>
              Autorizo a la óptica a usar estos datos para mi cita.{" "}
              <Link href="/privacidad" className={claseEnlace}>
                Cómo los cuidamos
              </Link>
            </>
          }
        />
      </fieldset>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <Boton type="submit" disabled={pendiente} className="self-start">
        {pendiente ? "Un momento…" : "Solicitar cita"}
      </Boton>
    </form>
  );
}
