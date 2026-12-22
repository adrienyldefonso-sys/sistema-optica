import Link from "next/link";
import { AccionBoton } from "@/componentes/accion-boton";
import { Buscador, claseEnlace, Etiqueta, Panel, Titulo } from "@/componentes/ui";
import {
  type AgendaDelDia,
  type Cita,
  ESTADOS_CITA,
  type EstadoCita,
  minutosDe,
  TONO_CITA,
} from "@/lib/agenda";
import { api } from "@/lib/api";
import { documento, nombreCompleto, type PacienteEnLista } from "@/lib/clinica";
import { diaDe, diaLargo, fechaHora, horaCampo, horaDe } from "@/lib/fechas";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import { cambiarEstadoCita, enlazarPaciente, guardarCita } from "../acciones";
import { FormularioCita } from "../formulario-cita";

/** Qué se puede hacer con la cita según cómo está; la primera es la habitual. */
const PASOS: Record<EstadoCita, [EstadoCita, string][]> = {
  SOLICITADA: [
    ["CONFIRMADA", "Confirmar cita"],
    ["CANCELADA", "Rechazar"],
  ],
  CONFIRMADA: [
    ["ATENDIDA", "Marcar atendida"],
    ["NO_ASISTIO", "No asistió"],
    ["CANCELADA", "Cancelar cita"],
  ],
  ATENDIDA: [["CONFIRMADA", "Volver a confirmada"]],
  NO_ASISTIO: [["CONFIRMADA", "Volver a confirmada"]],
  CANCELADA: [["CONFIRMADA", "Reactivar"]],
};

export default async function DetalleCita({ params, searchParams }: PageProps<"/agenda/[id]">) {
  const [{ id }, { buscar }] = await Promise.all([params, searchParams]);
  await exigirPermiso("agenda", "gestionar");
  const cita = await api<Cita>(`/citas/${encodeURIComponent(id)}`).catch(noEncontrado);
  const dia = diaDe(cita.inicio);
  const { optometristas } = await api<AgendaDelDia>(`/agenda?dia=${dia}`);
  const texto = typeof buscar === "string" ? buscar.slice(0, 100) : cita.telefono;
  return (
    <>
      <Titulo
        accion={<Etiqueta tono={TONO_CITA[cita.estado]}>{ESTADOS_CITA[cita.estado]}</Etiqueta>}
      >
        {cita.nombre}
      </Titulo>
      <p className="-mt-4 mb-6 text-tenue">
        <Link href={`/agenda?dia=${dia}`} className={claseEnlace}>
          {diaLargo(dia)}
        </Link>
        , {horaDe(cita.inicio)}, con {cita.optometrista.nombre}.
        {cita.origen === "WEB" && ` Pedida desde la web: ${fechaHora(cita.creadaEn)}`}
      </p>
      <div className="mb-6 flex flex-wrap gap-3">
        {PASOS[cita.estado].map(([estado, nombre], i) => (
          <AccionBoton
            key={estado}
            accion={cambiarEstadoCita.bind(null, cita.id, estado)}
            variante={i === 0 ? "primario" : "secundario"}
          >
            {nombre}
          </AccionBoton>
        ))}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <Panel titulo="Datos de la cita">
          <FormularioCita
            accion={guardarCita.bind(null, { citaId: cita.id, pacienteId: cita.pacienteId })}
            optometristas={optometristas}
            enviar="Guardar cambios"
            inicial={{
              ...cita,
              dia,
              hora: horaCampo(cita.inicio),
              duracion: minutosDe(cita),
            }}
          />
        </Panel>
        <Panel titulo="Ficha del paciente">
          {cita.paciente ? (
            <div className="flex flex-col items-start gap-4">
              <Link href={`/pacientes/${cita.paciente.id}`} className={claseEnlace}>
                {nombreCompleto(cita.paciente)}
              </Link>
              <AccionBoton accion={enlazarPaciente.bind(null, cita.id, null)}>
                Quitar el enlace
              </AccionBoton>
            </div>
          ) : (
            <Enlazar citaId={cita.id} texto={texto} />
          )}
        </Panel>
      </div>
    </>
  );
}

async function Enlazar({ citaId, texto }: { citaId: string; texto: string }) {
  const { pacientes } = await api<{ pacientes: PacienteEnLista[] }>(
    `/pacientes?${new URLSearchParams({ buscar: texto })}`,
  );
  return (
    <>
      <p className="mb-4 text-tenue">Enlázala para que la cita aparezca en su ficha.</p>
      <Buscador etiqueta="Documento, nombre o teléfono" valor={texto} />
      {pacientes.length === 0 ? (
        <p className="text-tenue">
          Nadie coincide. Si es su primera vez,{" "}
          <Link href="/pacientes/nuevo" className={claseEnlace}>
            registra al paciente
          </Link>{" "}
          y vuelve a buscarlo aquí.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-linea">
          {pacientes.slice(0, 5).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span>
                {nombreCompleto(p)}
                <span className="block text-sm text-tenue">{documento(p)}</span>
              </span>
              <AccionBoton accion={enlazarPaciente.bind(null, citaId, p.id)}>Enlazar</AccionBoton>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
