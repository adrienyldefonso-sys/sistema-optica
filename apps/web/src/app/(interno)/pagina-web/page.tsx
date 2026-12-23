import Link from "next/link";
import { claseBoton, claseEnlace, Panel, Titulo } from "@/componentes/ui";
import type { ConfiguracionWeb } from "@/lib/agenda";
import { api } from "@/lib/api";
import { exigirPermiso } from "@/lib/usuario";
import { guardarConfiguracion } from "./acciones";
import { FormularioWeb } from "./formulario";

export default async function PaginaWeb() {
  await exigirPermiso("web", "gestionar");
  const configuracion = await api<ConfiguracionWeb>("/web/configuracion");
  const faltan = [
    !configuracion.telefono && "el teléfono",
    !configuracion.whatsapp && "el WhatsApp, por donde se piden las citas",
    !configuracion.horario && "el horario de la tienda",
    !configuracion.mapa && "el enlace de Google Maps",
    !configuracion.facebook &&
      !configuracion.instagram &&
      !configuracion.tiktok &&
      "alguna red social",
  ].filter((dato) => dato !== false);
  return (
    <>
      <Titulo
        accion={
          <a href="/" target="_blank" className={claseBoton("secundario")}>
            Ver la web
          </a>
        }
      >
        Página web
      </Titulo>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel titulo="Datos que se publican">
          <FormularioWeb accion={guardarConfiguracion} configuracion={configuracion} />
        </Panel>
        <Panel titulo="Falta completar">
          {faltan.length === 0 && <p className="text-tenue">Todo está completo.</p>}
          {faltan.length > 0 && (
            <>
              <p className="mb-2">La web no muestra estos datos hasta que los escribas:</p>
              <ul className="mb-4 flex list-disc flex-col gap-1 pl-5">
                {faltan.map((dato) => (
                  <li key={dato}>{dato}</li>
                ))}
              </ul>
            </>
          )}
          <p className="text-sm text-tenue">
            La dirección se toma de{" "}
            <Link href="/sedes" className={claseEnlace}>
              Sedes
            </Link>
            .
          </p>
        </Panel>
      </div>
    </>
  );
}
