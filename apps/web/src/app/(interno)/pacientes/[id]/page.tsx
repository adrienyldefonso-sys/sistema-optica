import Link from "next/link";
import type { ReactNode } from "react";
import { claseBoton, claseEnlace, Etiqueta, Panel, Titulo } from "@/componentes/ui";
import { type Cita, ESTADOS_CITA, TONO_CITA } from "@/lib/agenda";
import { api } from "@/lib/api";
import {
  ANTECEDENTES_TEXTO,
  type Archivo,
  CONDICIONES,
  documento,
  nombreCompleto,
  type Paciente,
  PARENTESCOS,
} from "@/lib/clinica";
import { edad, fechaDia, fechaHora } from "@/lib/fechas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { obtenerHistorial, obtenerPaciente } from "../datos";
import { Archivos } from "./archivos";
import { LineaDeTiempo } from "./linea-de-tiempo";

export default async function Ficha({ params }: PageProps<"/pacientes/[id]">) {
  const { id } = await params;
  const usuario = await exigirPermiso("pacientes");
  const paciente = await obtenerPaciente(id);
  const [historial, archivos, citas] = await Promise.all([
    obtenerHistorial(id),
    api<Archivo[]>(`/pacientes/${id}/archivos`),
    puede(usuario, "agenda") ? api<Cita[]>(`/citas?pacienteId=${encodeURIComponent(id)}`) : [],
  ]);
  const esClinico = puede(usuario, "clinica", "gestionar");
  return (
    <>
      <Titulo
        accion={
          <div className="flex flex-wrap gap-3">
            {puede(usuario, "agenda", "gestionar") && (
              <Link href={`/agenda/nueva?paciente=${id}`} className={claseBoton("secundario")}>
                Agendar cita
              </Link>
            )}
            {esClinico && (
              <>
                <Link
                  href={`/pacientes/${id}/recetas/nueva`}
                  className={claseBoton("secundario")}
                >
                  Nueva receta
                </Link>
                <Link href={`/pacientes/${id}/consultas/nueva`} className={claseBoton()}>
                  Nueva consulta
                </Link>
              </>
            )}
            {puede(usuario, "ventas", "gestionar") && (
              <Link href={`/ventas/nueva?pacienteId=${id}`} className={claseBoton()}>
                Vender
              </Link>
            )}
          </div>
        }
      >
        {nombreCompleto(paciente)}
      </Titulo>
      <div className="grid items-start gap-6 lg:grid-cols-[20rem_1fr]">
        <div className="flex flex-col gap-6">
          <Datos paciente={paciente} editable={puede(usuario, "pacientes", "gestionar")} />
          {citas.length > 0 && <Citas citas={citas} />}
          <Antecedentes paciente={paciente} editable={esClinico} />
          <Archivos
            pacienteId={id}
            archivos={archivos}
            esClinico={esClinico}
            puedeSubir={puede(usuario, "pacientes", "gestionar")}
          />
        </div>
{/* En el celular va primero: es lo que más se consulta. */}
        <div className="order-first lg:order-none">
          <Panel titulo="Historial">
            {historial.recetas.length > 1 && (
              <p className="mb-4">
                <Link href={`/pacientes/${id}/evolucion`} className={claseEnlace}>
                  Comparar sus {historial.recetas.length} recetas
                </Link>
              </p>
            )}
            <LineaDeTiempo pacienteId={id} historial={historial} />
          </Panel>
        </div>
      </div>
    </>
  );
}

function Datos({ paciente, editable }: { paciente: Paciente; editable: boolean }) {
  const { apoderado, menores } = paciente;
  return (
    <Panel titulo="Datos">
      <dl className="flex flex-col gap-3">
        <Dato nombre="Documento">{documento(paciente)}</Dato>
        <Dato nombre="Nacimiento">
          {paciente.fechaNacimiento &&
            `${fechaDia(paciente.fechaNacimiento)} (${edad(paciente.fechaNacimiento)} años)`}
        </Dato>
        <Dato nombre="Teléfono">
          {paciente.telefono && (
            <a href={`tel:${paciente.telefono}`} className={claseEnlace}>
              {paciente.telefono}
            </a>
          )}
        </Dato>
        <Dato nombre="Correo">{paciente.email}</Dato>
        <Dato nombre="Dirección">{paciente.direccion}</Dato>
        <Dato nombre="Ocupación">{paciente.ocupacion}</Dato>
        {apoderado && (
          <Dato
            nombre={`Apoderado${paciente.parentesco ? ` (${PARENTESCOS[paciente.parentesco].toLowerCase()})` : ""}`}
          >
            <Link href={`/pacientes/${apoderado.id}`} className={claseEnlace}>
              {nombreCompleto(apoderado)}
            </Link>
            {apoderado.telefono && <span className="block">{apoderado.telefono}</span>}
          </Dato>
        )}
        {menores.length > 0 && (
          <Dato nombre="Menores a su cargo">
            {menores.map((menor) => (
              <Link
                key={menor.id}
                href={`/pacientes/${menor.id}`}
                className={`${claseEnlace} block`}
              >
                {nombreCompleto(menor)}
              </Link>
            ))}
          </Dato>
        )}
        <Dato nombre="Consentimiento de datos">
          {paciente.consentimientoEn ? (
            <Etiqueta tono="exito">Autorizado</Etiqueta>
          ) : (
            <Etiqueta tono="error">Falta registrarlo</Etiqueta>
          )}
        </Dato>
      </dl>
      {editable && (
        <Link
          href={`/pacientes/${paciente.id}/editar`}
          className={`${claseBoton("secundario")} mt-5`}
        >
          Editar datos
        </Link>
      )}
    </Panel>
  );
}

function Citas({ citas }: { citas: Cita[] }) {
  return (
    <Panel titulo="Citas">
      <ul className="flex flex-col divide-y divide-linea">
        {citas.map((cita) => (
          <li key={cita.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <Link href={`/agenda/${cita.id}`} className={claseEnlace}>
              {fechaHora(cita.inicio)}
            </Link>
            <Etiqueta tono={TONO_CITA[cita.estado]}>{ESTADOS_CITA[cita.estado]}</Etiqueta>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-tenue">{nombre}</dt>
      <dd className="break-words">{children || "—"}</dd>
    </div>
  );
}

function Antecedentes({
  paciente: { id, antecedentes },
  editable,
}: {
  paciente: Paciente;
  editable: boolean;
}) {
  const condiciones = Object.entries(CONDICIONES).filter(
    ([campo]) => antecedentes?.[campo as keyof typeof CONDICIONES],
  );
  const detalles = Object.entries(ANTECEDENTES_TEXTO).flatMap(([campo, nombre]) => {
    const texto = antecedentes?.[campo as keyof typeof ANTECEDENTES_TEXTO];
    return texto ? [{ nombre, texto }] : [];
  });
  return (
    <Panel titulo="Antecedentes">
      {!antecedentes && <p className="text-tenue">Aún no se registran.</p>}
      {antecedentes && condiciones.length + detalles.length === 0 && (
        <p className="text-tenue">Sin antecedentes de importancia.</p>
      )}
      {condiciones.length > 0 && (
        <ul className="mb-3 flex list-disc flex-col gap-1 pl-5">
          {condiciones.map(([campo, nombre]) => (
            <li key={campo}>{nombre}</li>
          ))}
        </ul>
      )}
      {detalles.length > 0 && (
        <dl className="flex flex-col gap-3">
          {detalles.map(({ nombre, texto }) => (
            <Dato key={nombre} nombre={nombre}>
              {texto}
            </Dato>
          ))}
        </dl>
      )}
      {editable && (
        <Link
          href={`/pacientes/${id}/antecedentes`}
          className={`${claseBoton("secundario")} mt-5`}
        >
          {antecedentes ? "Actualizar" : "Registrar"} antecedentes
        </Link>
      )}
    </Panel>
  );
}
