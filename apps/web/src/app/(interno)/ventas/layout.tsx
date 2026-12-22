import { Pestanas } from "@/componentes/pestanas";

const ENLACES = [
  { nombre: "Ventas", ruta: "/ventas" },
  { nombre: "Nueva venta", ruta: "/ventas/nueva" },
  { nombre: "Por cobrar", ruta: "/ventas/por-cobrar" },
  { nombre: "Precios", ruta: "/ventas/precios" },
];

export default function LayoutVentas({ children }: LayoutProps<"/ventas">) {
  return (
    <>
      <Pestanas nombre="Ventas" enlaces={ENLACES} />
      {children}
    </>
  );
}
