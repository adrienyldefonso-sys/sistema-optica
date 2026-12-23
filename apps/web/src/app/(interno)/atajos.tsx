"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Boton } from "@/componentes/ui";
import { Tecla } from "@/componentes/tecla";
import type { Atajo } from "@/lib/atajos";

/** Lleva el cursor al campo cuando la página termina de cargar. */
function enfocar(selector: string) {
  const limite = Date.now() + 5000;
  const reloj = setInterval(() => {
    const campo = document.querySelector<HTMLInputElement>(selector);
    if (campo) {
      campo.focus();
      campo.select();
    }
    if (campo || Date.now() > limite) clearInterval(reloj);
  }, 50);
  return () => clearInterval(reloj);
}

const aqui = () => location.pathname + location.search;

/** Una venta no es un <form>: marca su contenedor mientras tiene cambios. */
const EDITOR_CON_CAMBIOS = "[data-sin-guardar]";

/** Atajos de teclado del sistema, con su lista (F1) y el cuidado de no perder lo escrito. */
export function Atajos({ atajos }: { atajos: Atajo[] }) {
  const router = useRouter();
  const lista = useRef<HTMLDialogElement>(null);
  const aviso = useRef<HTMLDialogElement>(null);
  /** El formulario que tiene algo escrito sin guardar. */
  const escrito = useRef<HTMLFormElement>(null);
  const dejarDeEnfocar = useRef<() => void>(undefined);
  const [pendiente, setPendiente] = useState<Atajo>();

  const ir = ({ ruta, foco }: Atajo) => {
    lista.current?.close();
    aviso.current?.close();
    escrito.current = null;
    dejarDeEnfocar.current?.();
    if (ruta !== aqui()) {
      router.push(ruta);
      // Se busca el campo recién en la página nueva, no en la que se deja.
      if (foco) {
        const reloj = setInterval(() => {
          if (aqui() !== ruta) return;
          clearInterval(reloj);
          dejarDeEnfocar.current = enfocar(foco);
        }, 50);
        const limite = setTimeout(() => clearInterval(reloj), 10_000);
        dejarDeEnfocar.current = () => {
          clearInterval(reloj);
          clearTimeout(limite);
        };
      }
    } else if (foco) {
      dejarDeEnfocar.current = enfocar(foco);
    }
  };

  const pedir = (atajo: Atajo) => {
    const sinGuardar =
      escrito.current?.isConnected || document.querySelector(EDITOR_CON_CAMBIOS);
    if (sinGuardar && atajo.ruta !== aqui()) {
      lista.current?.close();
      setPendiente(atajo);
      aviso.current?.showModal();
    } else {
      ir(atajo);
    }
  };

  const alPulsar = useEffectEvent((evento: KeyboardEvent) => {
    if (evento.shiftKey || evento.altKey) return;
    if (evento.ctrlKey || evento.metaKey) {
      if (evento.key.toLowerCase() !== "s") return;
      // Ctrl+S guarda el formulario donde está el cursor, no la página web.
      evento.preventDefault();
      const formulario = document.activeElement?.closest("form");
      if (evento.repeat) return;
      if (formulario) formulario.requestSubmit();
      else document.querySelector<HTMLButtonElement>("[data-guardar]")?.click();
      return;
    }
    const atajo = atajos.find(({ tecla }) => tecla === evento.key);
    if (!atajo && evento.key !== "F1") return;
    evento.preventDefault();
    if (evento.repeat || aviso.current?.open) return;
    if (atajo) pedir(atajo);
    else if (lista.current?.open) lista.current.close();
    else lista.current?.showModal();
  });

  useEffect(() => {
    const pulsar = (evento: KeyboardEvent) => alPulsar(evento);
    const escribir = ({ target }: Event) => {
      const formulario = target instanceof Element && target.closest("form");
      // Los buscadores y los filtros, que no tienen `action`, no guardan nada.
      if (formulario && formulario.matches('[action]:not([role="search"])')) {
        escrito.current = formulario;
      }
    };
    const enviar = ({ target }: Event) => {
      if (target === escrito.current) escrito.current = null;
    };
    addEventListener("keydown", pulsar);
    addEventListener("input", escribir);
    addEventListener("submit", enviar);
    return () => {
      removeEventListener("keydown", pulsar);
      removeEventListener("input", escribir);
      removeEventListener("submit", enviar);
      dejarDeEnfocar.current?.();
    };
  }, []);

  const caja =
    "m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-white p-6 text-tinta shadow-xl backdrop:bg-noche/60";
  return (
    <>
      <dialog ref={lista} aria-labelledby="titulo-atajos" className={caja}>
        <h2 id="titulo-atajos" className="mb-3 text-xl font-semibold">
          Atajos de teclado
        </h2>
        <ul className="-mx-2">
          {atajos.map((atajo) => (
            <li key={atajo.tecla}>
              <button
                type="button"
                onClick={() => pedir(atajo)}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-2 text-left hover:bg-marca-suave"
              >
                {atajo.nombre}
                <Tecla>{atajo.tecla}</Tecla>
              </button>
            </li>
          ))}
          <li className="flex min-h-11 items-center justify-between gap-3 px-2">
            Guardar el formulario donde escribes <Tecla>Ctrl + S</Tecla>
          </li>
        </ul>
        <p className="mt-3 text-sm text-tenue">
          En algunas laptops hay que mantener presionada la tecla Fn.
        </p>
        <form method="dialog" className="mt-4">
          <Boton variante="secundario">Cerrar</Boton>
        </form>
      </dialog>

      <dialog ref={aviso} aria-labelledby="titulo-sin-guardar" className={caja}>
        <h2 id="titulo-sin-guardar" className="text-xl font-semibold">
          Tienes datos sin guardar
        </h2>
        <p className="mt-2">Si vas a «{pendiente?.nombre}», se pierde lo que escribiste aquí.</p>
        <form method="dialog" className="mt-5 flex flex-wrap gap-3">
          <Boton>Seguir aquí</Boton>
          <Boton
            type="button"
            variante="secundario"
            onClick={() => pendiente && ir(pendiente)}
          >
            Salir sin guardar
          </Boton>
        </form>
      </dialog>
    </>
  );
}
