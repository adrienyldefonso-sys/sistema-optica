import { Pestanas } from "../inventario/pestanas";

const ENLACES = [
  { nombre: "Órdenes de compra", ruta: "/compras" },
  { nombre: "Proveedores", ruta: "/compras/proveedores" },
];

export default function LayoutCompras({ children }: LayoutProps<"/compras">) {
  return (
    <>
      <Pestanas etiqueta="Compras" enlaces={ENLACES} />
      {children}
    </>
  );
}
