import Link from "next/link";
import { AccionBoton } from "@/componentes/accion-boton";
import { Paginacion } from "@/componentes/paginacion";
import { Boton, claseEnlace, Etiqueta, Seleccion, Tabla, Titulo } from "@/componentes/ui";
import { ESTADOS_RECORDATORIO, type Recordatorio, TIPOS_RECORDATORIO } from "@/lib/agenda";
import { api } from "@/lib/api";
import { fechaHora } from "@/lib/fechas";
import { leerBusqueda } from "@/lib/paginas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { procesarRecordatorios } from "./acciones";

const TONO = {
  PENDIENTE: "alerta",
  SIMULADO: "neutro",
  ENVIADO: "exito",
  FALLIDO: "error",
} as const;

export default async function Recordatorios({ searchParams }: PageProps<"/recordatorios">) {
  const [{ pagina }, { tipo: pedido }] = await Promise.all([
    leerBusqueda(searchParams),
    searchParams,
  ]);
  const usuario = await exigirPermiso("recordatorios");
  const tipo = typeof pedido === "string" && pedido in TIPOS_RECORDATORIO ? pedido : "";
  const consulta = (n: number) =>
    new URLSearchParams({ ...(tipo && { tipo }), pagina: String(n) }).toString();
  const { modo, recordatorios, total, paginas } = await api<{
    modo: string;
    recordatorios: Recordatorio[];
    total: number;
    paginas: number;
  }>(`/recordatorios?${consulta(pagina)}`);
  return (
    <>
      <Titulo
        accion={
          puede(usuario, "recordatorios", "gestionar") && (
            <AccionBoton accion={procesarRecordatorios}>Buscar avisos ahora</AccionBoton>
          )
        }
      >
        Recordatorios
      </Titulo>
      {modo === "prueba" && (
        <p className="mb-6 rounded-lg border border-alerta/30 bg-alerta-suave p-4 text-alerta">
          <strong className="font-semibold">Modo de prueba.</strong> El sistema arma los mensajes,
          pero no envía ninguno. Se enviarán cuando la óptica tenga su cuenta de WhatsApp o correo
          conectada.
        </p>
      )}
      <p className="mb-6 max-w-3xl text-tenue">
        Se avisa la cita confirmada un día antes, el trabajo cuando pasa a «Lista», y el control al
        cumplirse un año de la última receta. Se revisa cada 15 minutos, de 9 a. m. a 8 p. m.
      </p>
      <form className="mb-6 flex items-end gap-3">
        <div className="w-56">
          <Seleccion
            etiqueta="Tipo"
            name="tipo"
            vacio="Todos"
            opciones={Object.entries(TIPOS_RECORDATORIO)}
            defaultValue={tipo}
          />
        </div>
        <Boton type="submit" variante="secundario">
          Filtrar
        </Boton>
      </form>
      {recordatorios.length === 0 ? (
        <p className="text-tenue">Aún no hay avisos.</p>
      ) : (
        <>
          <Tabla columnas={["Fecha", "Para", "Aviso", "Mensaje", "Estado"]}>
            {recordatorios.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">{fechaHora(r.creadoEn)}</td>
                <td>
                  {r.pacienteId ? (
                    <Link href={`/pacientes/${r.pacienteId}`} className={claseEnlace}>
                      {r.nombre}
                    </Link>
                  ) : (
                    r.nombre
                  )}
                  <span className="block text-sm whitespace-nowrap text-tenue">
                    {r.canal === "WHATSAPP" ? "WhatsApp" : "Correo"}, {r.destino}
                  </span>
                </td>
                <td className="whitespace-nowrap">{TIPOS_RECORDATORIO[r.tipo]}</td>
                <td className="min-w-72 [overflow-wrap:anywhere]">{r.mensaje}</td>
                <td>
                  <Etiqueta tono={TONO[r.estado]}>{ESTADOS_RECORDATORIO[r.estado]}</Etiqueta>
                  {r.error && <span className="block text-sm text-error">{r.error}</span>}
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion
            {...{ pagina, paginas, total }}
            nombre={["aviso", "avisos"]}
            irA={(n) => `/recordatorios?${consulta(n)}`}
          />
        </>
      )}
    </>
  );
}
