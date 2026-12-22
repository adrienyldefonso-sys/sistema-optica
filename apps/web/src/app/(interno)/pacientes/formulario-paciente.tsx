"use client";

import { useState } from "react";
import { Formulario } from "@/componentes/formulario";
import { Campo, Casilla, Seleccion } from "@/componentes/ui";
import { DOCUMENTOS, PARENTESCOS, type Paciente } from "@/lib/clinica";
import { edad } from "@/lib/fechas";
import { guardarPaciente } from "./acciones";

const PATRONES: Record<string, { pattern: string; title: string }> = {
  DNI: { pattern: "\\s*[0-9]{8}\\s*", title: "8 dígitos" },
  CARNE_EXTRANJERIA: { pattern: "\\s*[A-Za-z0-9]{9,12}\\s*", title: "9 a 12 letras o números" },
  PASAPORTE: { pattern: "\\s*[A-Za-z0-9]{5,12}\\s*", title: "5 a 12 letras o números" },
};

/** Alta (sin `paciente`) y edición. */
export function FormularioPaciente({ paciente }: { paciente?: Paciente }) {
  const [nacimiento, setNacimiento] = useState(paciente?.fechaNacimiento?.slice(0, 10) ?? "");
  const esMenor = nacimiento !== "" && edad(nacimiento) < 18;
  const apoderado = paciente?.apoderado;
  return (
    <Formulario
      accion={guardarPaciente.bind(null, paciente?.id ?? null)}
      enviar={paciente ? "Guardar cambios" : "Registrar paciente"}
    >
      {(valores) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Documento
              tipo={valores.tipoDocumento ?? paciente?.tipoDocumento}
              numero={valores.numeroDocumento ?? paciente?.numeroDocumento}
            />
            <Campo
              etiqueta="Nombres"
              name="nombres"
              defaultValue={valores.nombres ?? paciente?.nombres}
              minLength={2}
              maxLength={80}
              autoComplete="off"
              required
            />
            <Campo
              etiqueta="Apellidos"
              name="apellidos"
              defaultValue={valores.apellidos ?? paciente?.apellidos}
              minLength={2}
              maxLength={80}
              autoComplete="off"
              required
            />
            <Campo
              etiqueta="Fecha de nacimiento"
              ayuda={nacimiento && edad(nacimiento) >= 0 ? `${edad(nacimiento)} años` : undefined}
              name="fechaNacimiento"
              type="date"
              min="1900-01-01"
              value={nacimiento}
              onChange={(e) => setNacimiento(e.target.value)}
              required
            />
            <Campo
              etiqueta="Teléfono"
              name="telefono"
              type="tel"
              defaultValue={valores.telefono ?? paciente?.telefono ?? ""}
              autoComplete="off"
            />
            <Campo
              etiqueta="Correo"
              name="email"
              type="email"
              defaultValue={valores.email ?? paciente?.email ?? ""}
              autoComplete="off"
            />
            <Campo
              etiqueta="Ocupación"
              name="ocupacion"
              defaultValue={valores.ocupacion ?? paciente?.ocupacion ?? ""}
              maxLength={80}
              autoComplete="off"
            />
          </div>
          <Campo
            etiqueta="Dirección"
            name="direccion"
            defaultValue={valores.direccion ?? paciente?.direccion ?? ""}
            maxLength={200}
            autoComplete="off"
          />
          {esMenor && (
            <fieldset className="rounded-md border border-linea p-4">
              <legend className="px-1 font-medium">Apoderado</legend>
              <p className="mb-4 text-sm text-tenue">
                El paciente es menor de edad. Si el apoderado ya está registrado, se enlaza por su
                documento.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Documento
                  prefijo="apoderado"
                  tipo={valores.apoderadoTipoDocumento ?? apoderado?.tipoDocumento}
                  numero={valores.apoderadoNumeroDocumento ?? apoderado?.numeroDocumento}
                />
                <Campo
                  etiqueta="Nombres del apoderado"
                  name="apoderadoNombres"
                  defaultValue={valores.apoderadoNombres ?? apoderado?.nombres}
                  minLength={2}
                  maxLength={80}
                  autoComplete="off"
                  required
                />
                <Campo
                  etiqueta="Apellidos del apoderado"
                  name="apoderadoApellidos"
                  defaultValue={valores.apoderadoApellidos ?? apoderado?.apellidos}
                  minLength={2}
                  maxLength={80}
                  autoComplete="off"
                  required
                />
                <Seleccion
                  etiqueta="Parentesco"
                  name="parentesco"
                  opciones={Object.entries(PARENTESCOS)}
                  vacio="Elige uno"
                  defaultValue={valores.parentesco ?? paciente?.parentesco ?? ""}
                  required
                />
                <Campo
                  etiqueta="Teléfono del apoderado"
                  name="apoderadoTelefono"
                  type="tel"
                  defaultValue={valores.apoderadoTelefono ?? apoderado?.telefono ?? ""}
                  autoComplete="off"
                />
              </div>
            </fieldset>
          )}
          <Casilla
            etiqueta={`${esMenor ? "El apoderado" : "El paciente"} autoriza el tratamiento de los datos personales y de salud (Ley 29733)`}
            name="consentimiento"
            defaultChecked={
              valores.consentimiento === undefined
                ? Boolean(paciente?.consentimientoEn)
                : valores.consentimiento === "on"
            }
          />
        </>
      )}
    </Formulario>
  );
}

function Documento({
  prefijo,
  tipo = "DNI",
  numero,
}: {
  prefijo?: "apoderado";
  tipo?: string;
  numero?: string;
}) {
  const [elegido, setElegido] = useState(tipo);
  const de = prefijo ? " del apoderado" : "";
  const nombre = (campo: string) =>
    prefijo ? `${prefijo}${campo}` : campo[0].toLowerCase() + campo.slice(1);
  return (
    <>
      <Seleccion
        etiqueta={`Documento${de}`}
        name={nombre("TipoDocumento")}
        opciones={Object.entries(DOCUMENTOS)}
        defaultValue={tipo}
        onChange={(e) => setElegido(e.target.value)}
      />
      <Campo
        etiqueta={`Número de documento${de}`}
        name={nombre("NumeroDocumento")}
        defaultValue={numero}
        inputMode={elegido === "DNI" ? "numeric" : undefined}
        {...PATRONES[elegido]}
        autoComplete="off"
        required
      />
    </>
  );
}
