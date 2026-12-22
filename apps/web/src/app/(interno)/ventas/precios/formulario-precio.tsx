"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import { TIPOS_VISION, type Calidad } from "@/lib/lunas";
import { guardarPrecioLuna } from "../acciones";

export function FormularioPrecio({ calidades }: { calidades: Calidad[] }) {
  return (
    <Formulario accion={guardarPrecioLuna} enviar="Guardar precio">
      {(valores) => (
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Seleccion
            etiqueta="Calidad"
            name="calidadId"
            opciones={calidades.map((c) => [c.id, c.nombre])}
            defaultValue={valores.calidadId ?? calidades[0]?.id}
          />
          <Seleccion
            etiqueta="Tipo"
            name="tipoVision"
            opciones={Object.entries(TIPOS_VISION)}
            defaultValue={valores.tipoVision ?? "MONOFOCAL"}
          />
          <Campo
            etiqueta="Esfera hasta"
            ayuda="Sin signo: 4 cubre de -4.00 a +4.00."
            name="esferaHasta"
            type="number"
            step="0.25"
            min={0}
            max={30}
            defaultValue={valores.esferaHasta ?? "5.50"}
            required
          />
          <Campo
            etiqueta="Cilindro hasta"
            ayuda="Sin signo."
            name="cilindroHasta"
            type="number"
            step="0.25"
            min={0}
            max={10}
            defaultValue={valores.cilindroHasta ?? "4.00"}
            required
          />
          <Campo
            etiqueta="Precio por luna (S/)"
            name="precio"
            type="number"
            step="0.01"
            min={0.01}
            defaultValue={valores.precio}
            required
          />
        </div>
      )}
    </Formulario>
  );
}
