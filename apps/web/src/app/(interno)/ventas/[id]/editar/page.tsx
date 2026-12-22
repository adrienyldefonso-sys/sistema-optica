import { redirect } from "next/navigation";
import { Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import {
  numeroVenta,
  type LineaVenta,
  type OpcionesLunas,
  type Precios,
  type Venta,
} from "@/lib/ventas";
import { FormularioVenta } from "../../formulario-venta";

export default async function EditarVenta({ params }: PageProps<"/ventas/[id]/editar">) {
  const { id } = await params;
  const usuario = await exigirPermiso("ventas", "gestionar");
  const venta = await api<Venta>(`/ventas/${encodeURIComponent(id)}`).catch(noEncontrado);
  if (venta.estado !== "COTIZACION") redirect(`/ventas/${venta.id}`);

  const lunas = venta.lineas.filter((l) => l.tipo === "LUNA");
  const [luna] = lunas;
  const [opciones, { servicios, limites }] = await Promise.all([
    venta.recetaId ? opcionesDe(venta.recetaId, luna) : null,
    api<Precios>("/precios"),
  ]);
  const items = (tipo: LineaVenta["tipo"]) =>
    venta.lineas
      .filter((l) => l.tipo === tipo)
      .map((l) => ({
        id: (l.articuloId ?? l.servicioId)!,
        nombre: l.descripcion,
        precio: Number(l.precioUnitario),
        cantidad: l.cantidad,
        stock: l.articulo?.stock,
      }));
  // El descuento que autorizó el administrador se puede conservar.
  const limite = Number(limites.find((l) => l.rol === usuario.rol)?.porcentaje ?? 0);
  const autorizado =
    Number(venta.subtotal) > 0 ? (Number(venta.descuento) / Number(venta.subtotal)) * 100 : 0;
  return (
    <>
      <Titulo>Cambiar {numeroVenta(venta.numero)}</Titulo>
      <FormularioVenta
        ventaId={venta.id}
        pacienteId={venta.paciente?.id ?? null}
        recetaId={venta.recetaId}
        opciones={opciones}
        servicios={servicios.filter((s) => s.activo)}
        limiteDescuento={Math.max(limite, Math.round(autorizado * 100) / 100)}
        inicial={{
          calidadId: luna?.calidadId ?? "",
          ojos: luna ? lunas.map((l) => l.ojo!) : ["OD", "OI"],
          precioUnitario: luna?.precioUnitario ?? "",
          articulos: items("ARTICULO"),
          servicios: items("SERVICIO"),
          descuento: Number(venta.descuento) > 0 ? venta.descuento : "",
          monturaPropia: venta.monturaPropia ?? "",
          observaciones: venta.observaciones ?? "",
        }}
      />
    </>
  );
}

/** Las opciones con que se cotizó: de cerca si la medida no es la de lejos. */
async function opcionesDe(recetaId: string, luna?: LineaVenta) {
  const pedir = (extra: Record<string, string>) =>
    api<OpcionesLunas>(
      `/ventas/opciones-lunas?${new URLSearchParams({ recetaId, ...extra })}`,
    );
  if (!luna) return pedir({});
  const tipoVision = luna.tipoVision!;
  const opciones = await pedir({ tipoVision });
  const deLejos = opciones.lunas.find((l) => l.ojo === luna.ojo)?.esfera;
  return deLejos === Number(luna.esfera) ? opciones : pedir({ tipoVision, uso: "CERCA" });
}
