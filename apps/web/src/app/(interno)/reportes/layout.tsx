import { Pestanas } from "../inventario/pestanas";

const ENLACES = [
  { nombre: "Ventas", ruta: "/reportes" },
  { nombre: "Margen por calidad", ruta: "/reportes/margen" },
  { nombre: "Sin rotación", ruta: "/reportes/sin-rotacion" },
];

export default function LayoutReportes({ children }: LayoutProps<"/reportes">) {
  return (
    <>
      <Pestanas etiqueta="Reportes" enlaces={ENLACES} />
      {children}
    </>
  );
}
