"use client";

import { useState } from "react";
import { Boton } from "@/componentes/ui";

/**
 * Comparte la receta con las apps del equipo (WhatsApp, correo). Donde el
 * navegador no puede compartir archivos, la descarga.
 */
export function EnviarPdf({ ruta, nombre }: { ruta: string; nombre: string }) {
  const [estado, setEstado] = useState<"" | "preparando" | "error">("");

  async function enviar() {
    setEstado("preparando");
    try {
      const respuesta = await fetch(ruta);
      if (respuesta.headers.get("Content-Type") !== "application/pdf") throw new Error();
      const archivo = new File([await respuesta.blob()], nombre, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [archivo] })) {
        await navigator.share({ files: [archivo] });
      } else {
        const url = URL.createObjectURL(archivo);
        const enlace = Object.assign(document.createElement("a"), { href: url, download: nombre });
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
      setEstado("");
    } catch (error) {
      // Cerrar el menú de compartir no es un error.
      const cancelado = error instanceof DOMException && error.name === "AbortError";
      setEstado(cancelado ? "" : "error");
    }
  }

  return (
    <Boton variante="secundario" onClick={enviar} disabled={estado === "preparando"}>
      {{ "": "Enviar PDF", preparando: "Un momento…", error: "No se pudo. Reintentar" }[estado]}
    </Boton>
  );
}
