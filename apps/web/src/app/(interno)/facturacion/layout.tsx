import { Suspense } from "react";
import { puede, usuarioActual } from "@/lib/usuario";
import { Pestanas } from "../inventario/pestanas";

const ENLACES = [
  { nombre: "Comprobantes", ruta: "/facturacion" },
  { nombre: "Por emitir", ruta: "/facturacion/por-emitir" },
];

export default function LayoutFacturacion({ children }: LayoutProps<"/facturacion">) {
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
  if (!puede(usuario, "ventas")) return null;
  return (
    <Pestanas
      etiqueta="Facturación"
      enlaces={
        puede(usuario, "sedes", "gestionar")
          ? [...ENLACES, { nombre: "Datos fiscales", ruta: "/facturacion/datos" }]
          : ENLACES
      }
    />
  );
}
