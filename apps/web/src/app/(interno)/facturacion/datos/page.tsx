import { Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { DatosFiscales, Modo } from "@/lib/facturacion";
import { exigirPermiso } from "@/lib/usuario";
import { guardarDatosFiscales } from "../acciones";
import { AvisoPrueba } from "../partes";
import { FormularioDatos } from "./formulario-datos";

export default async function Datos() {
  await exigirPermiso("sedes", "gestionar");
  const { modo, datos } = await api<{ modo: Modo; datos: DatosFiscales | null }>(
    "/comprobantes/datos-fiscales",
  );
  return (
    <>
      <Titulo>Datos fiscales de la óptica</Titulo>
      {modo === "PRUEBA" && <AvisoPrueba />}
      <div className="max-w-lg">
        <Panel>
          <FormularioDatos accion={guardarDatosFiscales} datos={datos} />
        </Panel>
      </div>
    </>
  );
}
