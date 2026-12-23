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
const LUNAS = [
  { nombre: "Lunas vendidas", ruta: "/inventario/avisos" },
  { nombre: "Ingreso de lunas", ruta: "/inventario/ingreso" },
  { nombre: "Conteo físico", ruta: "/inventario/conteos" },
];
const GESTION = [
  { nombre: "Valorización", ruta: "/inventario/valorizacion" },
  { nombre: "Calidades", ruta: "/inventario/calidades" },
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
  const enlaces = [
    ...CONSULTA,
    ...(puede(usuario, "lunas", "gestionar") ? LUNAS : []),
    ...(puede(usuario, "inventario", "gestionar") ? GESTION : []),
  ];
  return <Pestanas nombre="Inventario" enlaces={enlaces} />;
}
