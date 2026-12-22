import { Pestanas } from "@/componentes/pestanas";

const ENLACES = [
  { nombre: "Caja de hoy", ruta: "/caja" },
  { nombre: "Cierres anteriores", ruta: "/caja/cierres" },
];

export default function LayoutCaja({ children }: LayoutProps<"/caja">) {
  return (
    <>
      <Pestanas nombre="Caja" enlaces={ENLACES} />
      {children}
    </>
  );
}
