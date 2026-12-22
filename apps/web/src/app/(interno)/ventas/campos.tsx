"use client";

import { useState } from "react";
import { AreaTexto, Boton, Campo, Seleccion } from "@/componentes/ui";
import { soles } from "@/lib/lunas";
import { METODOS_PAGO, sumar, type Laboratorio, type MetodoPago } from "@/lib/ventas";

const METODOS = Object.entries(METODOS_PAGO) as [MetodoPago, string][];

/** Un importe por método, para cobrar con varios a la vez (RF-32). */
export function CamposPago({
  porCobrar,
  valores,
}: {
  porCobrar: string;
  valores: Record<string, string>;
}) {
  const [montos, setMontos] = useState<Partial<Record<MetodoPago, string>>>(() =>
    Object.fromEntries(METODOS.map(([m]) => [m, valores[`pago:${m}`] ?? ""])),
  );
  const [recibido, setRecibido] = useState("");
  const pagado = sumar(METODOS.map(([m]) => montos[m] || 0));
  const queda = sumar([porCobrar, -pagado]);
  const efectivo = Number(montos.EFECTIVO) || 0;
  const conReferencia = METODOS.some(([m]) => m !== "EFECTIVO" && Number(montos[m]) > 0);
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 font-medium">Cuánto paga ahora (S/)</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {METODOS.map(([metodo, nombre]) => (
          <div key={metodo} className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Campo
                etiqueta={nombre}
                name={`pago:${metodo}`}
                type="number"
                step="0.01"
                min={0}
                value={montos[metodo]}
                onChange={(e) => setMontos({ ...montos, [metodo]: e.target.value })}
              />
            </div>
            <Boton
              type="button"
              variante="secundario"
              aria-label={`Pagar lo que falta con ${nombre.toLowerCase()}`}
              onClick={() => {
                const resto = sumar([queda, montos[metodo] || 0]);
                setMontos({ ...montos, [metodo]: resto > 0 ? resto.toFixed(2) : "" });
              }}
            >
              Todo
            </Boton>
          </div>
        ))}
        {efectivo > 0 && (
          <Campo
            etiqueta="Billete que entrega"
            ayuda={
              Number(recibido) >= efectivo
                ? `Vuelto: ${soles(sumar([recibido, -efectivo]))}`
                : "Para calcular el vuelto. No se guarda."
            }
            type="number"
            step="0.01"
            min={0}
            value={recibido}
            onChange={(e) => setRecibido(e.target.value)}
          />
        )}
      </div>
      {conReferencia && (
        <Campo
          etiqueta="Número de operación (opcional)"
          name="referencia"
          defaultValue={valores.referencia}
          maxLength={60}
          autoComplete="off"
        />
      )}
      <p className={`tabular-nums ${queda < 0 ? "text-error" : "text-tenue"}`} aria-live="polite">
        {queda < 0
          ? `Los pagos superan lo que falta por ${soles(-queda)}.`
          : queda === 0
            ? "Queda pagado por completo."
            : `Quedará un saldo de ${soles(queda)}.`}
      </p>
    </fieldset>
  );
}

/** Fecha prometida, laboratorio y nota de la orden que se va a crear. */
export function CamposOrden({
  laboratorios,
  hoy,
  valores,
}: {
  laboratorios: Laboratorio[];
  hoy: string;
  valores: Record<string, string>;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Fecha prometida al cliente"
          name="fechaPrometida"
          type="date"
          min={hoy}
          defaultValue={valores.fechaPrometida}
          required
        />
        <Seleccion
          etiqueta="Laboratorio (opcional)"
          name="laboratorioId"
          vacio="Sin laboratorio"
          opciones={laboratorios.map((l) => [l.id, l.razonSocial])}
          defaultValue={valores.laboratorioId ?? ""}
        />
      </div>
      <AreaTexto
        etiqueta="Indicaciones para el taller (opcional)"
        name="notaOrden"
        defaultValue={valores.notaOrden}
        maxLength={500}
        rows={2}
      />
    </>
  );
}

export function CampoReembolso({ valores }: { valores: Record<string, string> }) {
  return (
    <Seleccion
      etiqueta="Cómo se devuelve el dinero"
      name="metodoReembolso"
      opciones={METODOS}
      defaultValue={valores.metodoReembolso ?? "EFECTIVO"}
    />
  );
}
