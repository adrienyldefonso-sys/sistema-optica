import type { Metadata } from "next";
import { Suspense } from "react";
import { Aviso } from "@/componentes/ui";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Iniciar sesión · AresVision" };

export default function Login({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-12">
      <header>
        <p className="text-3xl font-semibold tracking-tight text-marca">AresVision</p>
        <h1 className="mt-1 text-tenue">Entra con tu cuenta de la óptica</h1>
      </header>
      <Suspense fallback={<FormularioLogin />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Contenido({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { volver, vencida } = await searchParams;
  return (
    <>
      {vencida !== undefined && (
        <Aviso tipo="error">Tu sesión terminó. Vuelve a iniciar sesión.</Aviso>
      )}
      <FormularioLogin volver={typeof volver === "string" ? volver : undefined} />
    </>
  );
}
