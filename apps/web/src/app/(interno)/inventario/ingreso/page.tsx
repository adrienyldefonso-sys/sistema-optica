import { Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { ejes, type Proveedor } from "@/lib/lunas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { registrarIngreso } from "../acciones";
import { leerSeleccion, SelectorLuna, SinCalidades } from "../seleccion";
import { FormularioIngreso } from "./formulario-ingreso";

export default async function Ingreso({ searchParams }: PageProps<"/inventario/ingreso">) {
  const parametros = await searchParams;
  const usuario = await exigirPermiso("lunas", "gestionar");
  // Las compras y los costos son del administrador.
  const conCompras = puede(usuario, "inventario", "gestionar");
  const [{ calidades, calidad, tipoVision }, proveedores] = await Promise.all([
    leerSeleccion(parametros, { soloActivas: true }),
    conCompras ? api<Proveedor[]>("/proveedores") : [],
  ]);
  if (!calidad) return <SinCalidades />;
  return (
    <>
      <Titulo>Registrar ingreso de lunas</Titulo>
      <SelectorLuna calidades={calidades} calidadId={calidad.id} tipoVision={tipoVision} />
      <FormularioIngreso
        key={`${calidad.id}-${tipoVision}`}
        accion={registrarIngreso.bind(null, { calidadId: calidad.id, tipoVision })}
        proveedores={proveedores.filter((p) => p.activo)}
        conCompras={conCompras}
        nombre={calidad.nombre}
        {...ejes(calidad, [])}
      />
    </>
  );
}
