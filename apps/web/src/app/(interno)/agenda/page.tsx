import Link from "next/link";
import { Campo, Boton, claseBoton, claseEnlace, Etiqueta, Panel, Titulo } from "@/componentes/ui";
import { type AgendaDelDia, type Cita, ESTADOS_CITA, TONO_CITA } from "@/lib/agenda";
import { api } from "@/lib/api";
import { diaDe, diaLargo, horaCampo, horaDe, hoy, sumarDias } from "@/lib/fechas";
import { exigirPermiso, puede } from "@/lib/usuario";

export default async function Agenda({ searchParams }: PageProps<"/agenda">) {
  const { dia: pedido } = await searchParams;
  const usuario = await exigirPermiso("agenda");
  const dia = esDia(pedido) ? pedido : hoy();
  const { optometristas, porConfirmar } = await api<AgendaDelDia>(`/agenda?dia=${dia}`);
  const gestiona = puede(usuario, "agenda", "gestionar");
  return (
    <>
      <Titulo
        accion={
          gestiona && (
            <div className="flex flex-wrap gap-3">
              <Link href="/agenda/horarios" className={claseBoton("secundario")}>
                Horarios
              </Link>
              <Link href={`/agenda/nueva?dia=${dia}`} className={claseBoton()}>
                Nueva cita
              </Link>
            </div>
          )
        }
      >
        Agenda de citas
      </Titulo>

      {porConfirmar.length > 0 && (
        <section className="mb-6 rounded-lg border border-alerta/30 bg-alerta-suave p-5">
          <h2 className="mb-3 text-lg font-semibold">
            Pedidas desde la web, por confirmar ({porConfirmar.length})
          </h2>
          <ul className="flex flex-col divide-y divide-alerta/20">
            {porConfirmar.map((cita) => (
              <li key={cita.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                <Link href={`/agenda/${cita.id}`} className={claseEnlace}>
                  {cita.nombre}
                </Link>
                <span>
                  {diaLargo(diaDe(cita.inicio))}, {horaDe(cita.inicio)}
                </span>
                <span className="text-tenue">{cita.telefono}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <Link href={`/agenda?dia=${sumarDias(dia, -1)}`} className={claseBoton("secundario")}>
          Día anterior
        </Link>
        <form className="flex items-end gap-3">
          <Campo key={dia} etiqueta="Día" name="dia" type="date" defaultValue={dia} required />
          <Boton type="submit" variante="secundario">
            Ver
          </Boton>
        </form>
        <Link href={`/agenda?dia=${sumarDias(dia, 1)}`} className={claseBoton("secundario")}>
          Día siguiente
        </Link>
        {dia !== hoy() && (
          <Link href="/agenda" className={`${claseEnlace} flex min-h-11 items-center px-2`}>
            Hoy
          </Link>
        )}
      </div>
      <h2 className="mb-4 text-lg font-semibold first-letter:uppercase">{diaLargo(dia)}</h2>

      {optometristas.length === 0 ? (
        <p className="text-tenue">
          No hay optometristas activos en esta sede. El administrador los crea en Usuarios.
        </p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {optometristas.map((o) => (
            <Panel key={o.id} titulo={o.nombre}>
              {o.bloqueo && <p className="mb-3 text-error">No atiende este día.</p>}
              {!o.tieneHorario && (
                <p className="mb-3 text-tenue">
                  Aún no tiene horario: la web no ofrece sus horas.
                </p>
              )}
              {o.citas.length === 0 ? (
                <p className="text-tenue">Sin citas.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-linea">
                  {o.citas.map((cita) => (
                    <Renglon key={cita.id} cita={cita} />
                  ))}
                </ul>
              )}
              {gestiona && o.libres.length > 0 && (
                <div className="mt-4 border-t border-linea pt-4">
                  <h3 className="mb-2 text-sm font-medium">Horas libres</h3>
                  <ul className="flex flex-wrap gap-2">
                    {o.libres.map((hora) => (
                      <li key={hora}>
                        <Link
                          href={`/agenda/nueva?dia=${dia}&hora=${horaCampo(hora)}&optometrista=${o.id}`}
                          className={claseBoton("secundario")}
                        >
                          {horaDe(hora)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}

function Renglon({ cita }: { cita: Cita }) {
  const inactiva = cita.estado === "CANCELADA" || cita.estado === "NO_ASISTIO";
  return (
    <li className="flex items-start gap-4 py-3">
      <span className={`w-24 shrink-0 tabular-nums ${inactiva ? "text-tenue line-through" : ""}`}>
        {horaDe(cita.inicio)}
      </span>
      <span className="min-w-0 flex-1">
        <Link href={`/agenda/${cita.id}`} className={claseEnlace}>
          {cita.nombre}
        </Link>
        {cita.motivo && <span className="block text-sm text-tenue">{cita.motivo}</span>}
      </span>
      <Etiqueta tono={TONO_CITA[cita.estado]}>{ESTADOS_CITA[cita.estado]}</Etiqueta>
    </li>
  );
}

const esDia = (valor: unknown): valor is string =>
  typeof valor === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(valor) &&
  !Number.isNaN(Date.parse(valor));
