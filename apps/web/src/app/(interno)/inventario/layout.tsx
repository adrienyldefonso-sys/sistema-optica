import { Suspense } from "react";
import { Pestanas } from "@/componentes/pestanas";
import { puede, usuarioActual } from "@/lib/usuario";

const CONSULTA = [
  { nombre: "Lunas", ruta: "/inventario" },
  { nombre: "Monturas y accesorios", ruta: "/inventario/articulos" },
  { nombre: "Disponibilidad", ruta: "/inventario/disponibilidad" },
  { nombre: "Lunas por reponer", ruta: "/inventario/alertas" },
  { nombre: "Movimientos", ruta: "/inventario/movimientos" },
];
const GESTION = [
  { nombre: "Ingreso de lunas", ruta: "/inventario/ingreso" },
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
  return (
    <Pestanas nombre="Inventario" enlaces={gestiona ? [...CONSULTA, ...GESTION] : CONSULTA} />
  );
}
