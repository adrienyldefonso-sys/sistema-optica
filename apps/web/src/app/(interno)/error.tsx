"use client";

import { Aviso, Boton } from "@/componentes/ui";

export default function ErrorInterno({ retry }: { retry: () => void }) {
  return (
    <div className="flex max-w-md flex-col items-start gap-4">
      <Aviso tipo="error">
        No se pudo cargar esta pantalla. Revisa tu conexión e intenta de nuevo.
      </Aviso>
      <Boton onClick={() => retry()}>Reintentar</Boton>
    </div>
  );
}
