"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icono } from "@/componentes/iconos";
import { textoAviso, type Aviso, type Pendientes } from "@/lib/avisos";

const RUTA = "/inventario/avisos";
const CADA = 30_000;
/** Sin nadie usando el equipo no se consulta: así la sesión vence como siempre. */
const INACTIVO = 10 * 60_000;

/** Enlace del menú con las ventas de lunas sin ver, y un aviso cuando entra una nueva. */
export function AvisosVenta({ inicial }: { inicial: Pendientes }) {
  const [recibido, setRecibido] = useState(inicial);
  const [pendientes, setPendientes] = useState(inicial);
  const [cerrado, setCerrado] = useState(inicial.ultimo?.id);
  const activo = usePathname().startsWith(RUTA);

  // El servidor volvió a dibujar el menú, por ejemplo al marcarlos como vistos.
  if (recibido !== inicial) {
    setRecibido(inicial);
    setPendientes(inicial);
    setCerrado(inicial.ultimo?.id);
  }

  useEffect(() => {
    let ultimoUso = Date.now();
    const usar = () => {
      ultimoUso = Date.now();
    };
    const consultar = async () => {
      if (document.hidden || Date.now() - ultimoUso > INACTIVO) return;
      try {
        const respuesta = await fetch(`${RUTA}/pendientes`);
        // Con la sesión vencida redirige a /login; se verá al navegar.
        if (respuesta.ok && !respuesta.redirected) setPendientes(await respuesta.json());
      } catch {
        // Sin conexión: se intenta en la siguiente vuelta.
      }
    };
    const reloj = setInterval(consultar, CADA);
    const eventos = ["pointerdown", "pointermove", "keydown"] as const;
    for (const evento of eventos) addEventListener(evento, usar, { passive: true });
    return () => {
      clearInterval(reloj);
      for (const evento of eventos) removeEventListener(evento, usar);
    };
  }, []);

  const { nuevos, ultimo } = pendientes;
  return (
    <>
      <Link
        href={RUTA}
        aria-current={activo ? "page" : undefined}
        className={`flex min-h-11 items-center gap-3 rounded-md px-3 transition-colors ${
          activo ? "bg-white font-medium text-marca" : "text-white hover:bg-white/10"
        }`}
      >
        <Icono nombre="lunas" />
        <span className="flex-1">Lunas vendidas</span>
        {nuevos > 0 && (
          <span className="min-w-6 rounded-full bg-alerta-suave px-2 py-0.5 text-center text-sm font-semibold text-alerta">
            {nuevos}
            <span className="sr-only"> sin ver</span>
          </span>
        )}
      </Link>
      {/* Fuera del menú, que en el celular está cerrado. */}
      {ultimo &&
        ultimo.id !== cerrado &&
        createPortal(
          <div role="alert" className="fixed right-4 bottom-4 left-4 z-50 sm:left-auto sm:w-96">
            <Emergente aviso={ultimo} cerrar={() => setCerrado(ultimo.id)} />
          </div>,
          document.body,
        )}
    </>
  );
}

function Emergente({ aviso, cerrar }: { aviso: Aviso; cerrar: () => void }) {
  return (
    <div className="rounded-lg border border-linea bg-white p-4 text-tinta shadow-lg">
      <p className="font-semibold">{aviso.garantia ? "Garantía de lunas" : "Se vendieron lunas"}</p>
      <p className="mt-1">{textoAviso(aviso)}</p>
      <div className="mt-3 flex gap-4">
        <Link
          href={RUTA}
          onClick={cerrar}
          className="flex min-h-11 items-center font-medium text-marca underline underline-offset-4"
        >
          Ver aviso
        </Link>
        <button type="button" onClick={cerrar} className="min-h-11 text-tenue hover:text-tinta">
          Cerrar
        </button>
      </div>
    </div>
  );
}
