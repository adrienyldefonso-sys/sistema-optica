"use client";

import { Formulario } from "@/componentes/formulario";
import { AreaTexto, Campo, Casilla } from "@/componentes/ui";
import type { ConfiguracionWeb } from "@/lib/agenda";
import type { Estado } from "@/lib/formularios";

export function FormularioWeb({
  accion,
  configuracion: c,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  configuracion: ConfiguracionWeb;
}) {
  return (
    <Formulario accion={accion} enviar="Guardar cambios">
      {(v) => {
        // Tras enviar, `valores` trae la casilla: "on" o vacío.
        const precios = "mostrarPrecios" in v ? v.mostrarPrecios === "on" : c.mostrarPrecios;
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo
                etiqueta="Teléfono"
                name="telefono"
                type="tel"
                defaultValue={v.telefono ?? c.telefono ?? ""}
              />
              <Campo
                etiqueta="WhatsApp"
                name="whatsapp"
                type="tel"
                ayuda="Aquí llegan las citas y consultas de la web. Ejemplo: 987 654 321"
                defaultValue={v.whatsapp ?? c.whatsapp ?? ""}
              />
            </div>
            <Campo
              etiqueta="Correo"
              name="email"
              type="email"
              defaultValue={v.email ?? c.email ?? ""}
            />
            <Campo
              etiqueta="Horario de la tienda"
              name="horario"
              ayuda="Tal como quieres que se lea en la web."
              maxLength={200}
              defaultValue={v.horario ?? c.horario ?? ""}
            />
            <Campo
              etiqueta="Enlace de Google Maps"
              name="mapa"
              type="url"
              defaultValue={v.mapa ?? c.mapa ?? ""}
            />
            <Campo
              etiqueta="Facebook"
              name="facebook"
              type="url"
              defaultValue={v.facebook ?? c.facebook ?? ""}
            />
            <Campo
              etiqueta="Instagram"
              name="instagram"
              type="url"
              defaultValue={v.instagram ?? c.instagram ?? ""}
            />
            <Campo
              etiqueta="TikTok"
              name="tiktok"
              type="url"
              defaultValue={v.tiktok ?? c.tiktok ?? ""}
            />
            <AreaTexto
              etiqueta="Marcas de monturas"
              name="marcas"
              rows={6}
              ayuda="Una por línea, escritas como figuran en la varilla."
              defaultValue={v.marcas ?? c.marcas.join("\n")}
            />
            <Campo
              etiqueta="Duración de cada cita, en minutos"
              name="duracionCita"
              type="number"
              min={10}
              max={120}
              step={5}
              defaultValue={v.duracionCita ?? c.duracionCita}
              required
            />
            <Casilla
              key={String(precios)}
              etiqueta="Mostrar el precio de las monturas"
              name="mostrarPrecios"
              defaultChecked={precios}
            />
          </>
        );
      }}
    </Formulario>
  );
}
