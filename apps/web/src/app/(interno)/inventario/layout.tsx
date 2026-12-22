import { Suspense } from "react";
import { puede, usuarioActual } from "@/lib/usuario";
import { Pestanas } from "./pestanas";

const CONSULTA = [
  { nombre: "Stock", ruta: "/inventario" },
  { nombre: "Disponibilidad", ruta: "/inventario/disponibilidad" },
  { nombre: "Alertas", ruta: "/inventario/alertas" },
  { nombre: "Movimientos", ruta: "/inventario/movimientos" },
];
const GESTION = [
  { nombre: "Registrar ingreso", ruta: "/inventario/ingreso" },
  { nombre: "Conteo físico", ruta: "/inventario/conteos" },
  { nombre: "Valorización", ruta: "/inventario/valorizacion" },
  { nombre: "Calidades", ruta: "/inventario/calidades" },
  { nombre: "Proveedores", ruta: "/inventario/proveedores" },
];

export default function LayoutInventario({ children }: LayoutProps<"/inventario">) {
  return (
    <>
      <Suspense>
        <Navegacion />
      </Suspense>
      {children}
    </>
  );
}

async function Navegacion() {
  const usuario = await usuarioActual();
  if (!puede(usuario, "inventario")) return null;
  const gestiona = puede(usuario, "inventario", "gestionar");
  return <Pestanas enlaces={gestiona ? [...CONSULTA, ...GESTION] : CONSULTA} />;
}
