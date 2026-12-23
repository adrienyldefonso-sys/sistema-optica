import recortable from "../iconos/sistema-recortable-512.png";
import grande from "../iconos/sistema-512.png";
import chico from "../iconos/sistema-192.png";

/**
 * Permite instalar el sistema como aplicación en la PC, la laptop o el celular. Solo lo
 * enlazan el sistema y su inicio de sesión: la web pública no se ofrece para instalar.
 */
export function GET() {
  const icono = ({ src, width, height }: typeof chico, purpose: string) => ({
    src,
    sizes: `${width}x${height}`,
    type: "image/png",
    purpose,
  });
  return Response.json(
    {
      id: "/inicio",
      name: "Ares Vision, sistema de la óptica",
      short_name: "Ares Vision",
      description: "Pacientes, ventas e inventario de la óptica Ares Vision",
      lang: "es",
      start_url: "/inicio",
      scope: "/",
      display: "standalone",
      background_color: "#0b2f3a",
      theme_color: "#0b2f3a",
      icons: [icono(chico, "any"), icono(grande, "any"), icono(recortable, "maskable")],
      shortcuts: [
        { name: "Nueva venta", url: "/ventas/nueva" },
        { name: "Buscar paciente", url: "/pacientes" },
        { name: "¿Hay lunas?", url: "/inventario/disponibilidad" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
