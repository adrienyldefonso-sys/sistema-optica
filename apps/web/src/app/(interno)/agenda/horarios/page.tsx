import Link from "next/link";
import { AccionBoton } from "@/componentes/accion-boton";
import { claseEnlace, Panel, Titulo } from "@/componentes/ui";
import type { HorarioDe } from "@/lib/agenda";
import { api } from "@/lib/api";
import { fechaDia } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/usuario";
import { borrarBloqueo, crearBloqueo, guardarHorario } from "../acciones";
import { FormularioBloqueo, FormularioHorario } from "./formularios";

export default async function Horarios() {
  const usuario = await exigirPermiso("agenda");
  const optometristas = await api<HorarioDe[]>("/agenda/horarios");
  return (
    <>
      <Titulo>Horarios de atención</Titulo>
      <p className="mb-6 max-w-2xl text-tenue">
        La web ofrece las horas libres dentro de estos horarios. Cada optometrista cambia el suyo, y
        el administrador el de todos.{" "}
        <Link href="/agenda" className={claseEnlace}>
          Volver a la agenda
        </Link>
      </p>
      {optometristas.length === 0 && (
        <p className="text-tenue">
          No hay optometristas activos en esta sede. El administrador los crea en Usuarios.
        </p>
      )}
      <div className="flex flex-col gap-6">
        {optometristas.map((o) => {
          const editable = usuario.rol === "ADMINISTRADOR" || usuario.id === o.id;
          return (
            <Panel key={o.id} titulo={o.nombre}>
              <div className="flex flex-col gap-8">
                <FormularioHorario
                  accion={guardarHorario.bind(null, o.id)}
                  horarios={o.horarios}
                  editable={editable}
                />
                <div className="max-w-md border-t border-linea pt-6">
                  <h3 className="mb-3 font-semibold">Días que no atiende</h3>
                  {o.bloqueos.length === 0 && <p className="mb-4 text-tenue">Ninguno por venir.</p>}
                  <ul className="mb-4 flex flex-col divide-y divide-linea">
                    {o.bloqueos.map((b) => (
                      <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span>
                          {fechaDia(b.desde)}
                          {b.hasta !== b.desde && ` al ${fechaDia(b.hasta)}`}
                          {b.motivo && <span className="block text-sm text-tenue">{b.motivo}</span>}
                        </span>
                        {editable && (
                          <AccionBoton accion={borrarBloqueo.bind(null, b.id)}>Quitar</AccionBoton>
                        )}
                      </li>
                    ))}
                  </ul>
                  {editable && <FormularioBloqueo accion={crearBloqueo.bind(null, o.id)} />}
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
