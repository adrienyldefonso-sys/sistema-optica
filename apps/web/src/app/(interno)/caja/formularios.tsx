"use client";

import { Formulario } from "@/componentes/formulario";
import { AreaTexto, Campo, Seleccion } from "@/componentes/ui";
import { abrirCaja, cerrarCaja, moverCaja } from "./acciones";

export function Abrir() {
  return (
    <Formulario accion={abrirCaja} enviar="Abrir caja">
      {(valores) => (
        <Campo
          etiqueta="Efectivo con el que empieza (S/)"
          ayuda="El sencillo para dar vuelto. Puede ser 0."
          name="montoInicial"
          type="number"
          step="0.01"
          min={0}
          defaultValue={valores.montoInicial}
          required
        />
      )}
    </Formulario>
  );
}

export function Mover() {
  return (
    <Formulario accion={moverCaja} enviar="Registrar" variante="secundario">
      {(valores) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Seleccion
              etiqueta="Movimiento"
              name="tipo"
              opciones={[
                ["EGRESO", "Sale efectivo"],
                ["INGRESO", "Entra efectivo"],
              ]}
              defaultValue={valores.tipo ?? "EGRESO"}
            />
            <Campo
              etiqueta="Monto (S/)"
              name="monto"
              type="number"
              step="0.01"
              min={0.01}
              defaultValue={valores.monto}
              required
            />
          </div>
          <Campo
            etiqueta="Concepto"
            name="concepto"
            placeholder="Movilidad al laboratorio"
            defaultValue={valores.concepto}
            minLength={3}
            maxLength={200}
            required
          />
        </>
      )}
    </Formulario>
  );
}

export function Cerrar() {
  return (
    <Formulario accion={cerrarCaja} enviar="Cerrar caja">
      {(valores) => (
        <>
          <Campo
            etiqueta="Efectivo contado (S/)"
            name="montoArqueo"
            type="number"
            step="0.01"
            min={0}
            defaultValue={valores.montoArqueo}
            required
          />
          <AreaTexto
            etiqueta="Observaciones"
            ayuda="Obligatorias si el efectivo no cuadra."
            name="observaciones"
            defaultValue={valores.observaciones}
            maxLength={500}
          />
        </>
      )}
    </Formulario>
  );
}
