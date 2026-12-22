import { Pestanas } from "@/componentes/pestanas";

const ENLACES = [
  { nombre: "Órdenes de compra", ruta: "/compras" },
  { nombre: "Proveedores", ruta: "/compras/proveedores" },
];

export default function LayoutCompras({ children }: LayoutProps<"/compras">) {
  return (
    <>
      <Pestanas nombre="Compras" enlaces={ENLACES} />
      {children}
    </>
  );
}
