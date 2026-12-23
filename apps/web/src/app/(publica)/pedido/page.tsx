import type { Metadata } from "next";
import { Suspense } from "react";
import { Aviso, Boton, Campo } from "@/componentes/ui";
import { ApiError, apiPublica } from "@/lib/api";
import type { ESTADOS_ORDEN } from "@/lib/clinica";
import { diaDe, diaLargo } from "@/lib/fechas";
import { visitante } from "@/lib/optica";
import { Encabezado } from "../encabezado";
import mesa from "../imagenes/mesa.webp";

export const metadata: Metadata = {
  title: "Consultar mi pedido",
  description: "Escribe el código de tu pedido y mira en qué van tus lentes.",
  alternates: { canonical: "/pedido" },
};

type Pedido = {
  codigo: string;
  estado: keyof typeof ESTADOS_ORDEN;
  fechaPrometida: string;
  fechaEntrega: string | null;
};

const PASOS = [
  ["REGISTRADA", "Pedido registrado"],
  ["EN_LABORATORIO", "Lunas en el laboratorio"],
  ["EN_MONTAJE", "Armando tus lentes"],
  ["CONTROL_CALIDAD", "Última revisión"],
  ["LISTA", "Listos para recoger"],
  ["ENTREGADA", "Entregados"],
] as const;

export default function ConsultarPedido({ searchParams }: PageProps<"/pedido">) {
  return (
    <>
      <Encabezado imagen={mesa} titulo="Consultar mi pedido">
        El código está en la orden que te dimos al comprar.
      </Encabezado>
      <div className="mx-auto max-w-2xl px-4 pb-20 sm:px-6">
        <Suspense fallback={<Consulta />}>
          <Contenido searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

function Consulta({ codigo }: { codigo?: string }) {
  return (
    <form className="mb-8 flex flex-wrap items-end gap-3">
      <div className="min-w-56 flex-1">
        <Campo
          key={codigo}
          etiqueta="Código del pedido"
          name="codigo"
          placeholder="AV-XXXX-XXXX"
          defaultValue={codigo}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          required
        />
      </div>
      <Boton type="submit">Consultar</Boton>
    </form>
  );
}

async function Contenido({ searchParams }: Pick<PageProps<"/pedido">, "searchParams">) {
  const { codigo: escrito } = await searchParams;
  const codigo = typeof escrito === "string" ? escrito.trim().slice(0, 20) : "";
  if (!codigo) return <Consulta />;
  let pedido: Pedido;
  try {
    pedido = await apiPublica<Pedido>(`/publico/pedidos/${encodeURIComponent(codigo)}`, {
      visitante: await visitante(),
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return (
      <>
        <Consulta codigo={codigo} />
        <Aviso tipo="error">{error.message}</Aviso>
      </>
    );
  }
  const actual = PASOS.findIndex(([estado]) => estado === pedido.estado);
  return (
    <>
      <Consulta codigo={pedido.codigo} />
      <section aria-label={`Pedido ${pedido.codigo}`} className="rounded-3xl bg-bruma p-6 sm:p-8">
        <h2 className="text-2xl font-semibold">{PASOS[actual]?.[1]}</h2>
        <p className="mt-1 mb-6">
          {pedido.fechaEntrega
            ? `Los recogiste el ${diaLargo(diaDe(pedido.fechaEntrega))}.`
            : pedido.estado === "LISTA"
              ? "Ya puedes pasar por ellos a la tienda."
              : `Fecha prometida: ${diaLargo(pedido.fechaPrometida.slice(0, 10))}.`}
        </p>
        <ol className="flex flex-col">
          {PASOS.map(([estado, nombre], i) => (
            <li
              key={estado}
              aria-current={i === actual ? "step" : undefined}
              className="relative flex gap-4 pb-5 last:pb-0"
            >
              {i < PASOS.length - 1 && (
                <span
                  aria-hidden
                  className={`absolute top-5 left-[0.56rem] h-full w-0.5 ${i < actual ? "bg-marca" : "bg-marca/20"}`}
                />
              )}
              <span
                aria-hidden
                className={`relative mt-0.5 size-5 shrink-0 rounded-full border-2 ${
                  i <= actual ? "border-marca bg-marca" : "border-marca/30 bg-white"
                }`}
              />
              <span
                className={
                  i === actual ? "font-semibold" : i > actual ? "text-tenue" : undefined
                }
              >
                {nombre}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
