"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";
import { TIPOS_VISION, type Calidad } from "@/lib/lunas";

const RANGO = [
  { name: "esferaDesde", etiqueta: "Esfera desde", min: -30, max: 30, inicial: "-2.00" },
  { name: "esferaHasta", etiqueta: "Esfera hasta", min: -30, max: 30, inicial: "0.00" },
  { name: "cilindroDesde", etiqueta: "Cilindro desde", min: -10, max: 0, inicial: "-1.00" },
  { name: "cilindroHasta", etiqueta: "Cilindro hasta", min: -10, max: 0, inicial: "0.00" },
];

export function FormularioMinimos({
  accion,
  calidades,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  calidades: Calidad[];
}) {
  return (
    <Formulario accion={accion} enviar="Guardar mínimos">
      {(valores) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Seleccion
            etiqueta="Calidad"
            name="calidadId"
            opciones={calidades.map((c) => [c.id, c.nombre])}
            defaultValue={valores.calidadId ?? calidades[0].id}
          />
          <Seleccion
            etiqueta="Tipo"
            name="tipoVision"
            opciones={Object.entries(TIPOS_VISION)}
            defaultValue={valores.tipoVision ?? "MONOFOCAL"}
          />
          {RANGO.map(({ inicial, ...campo }) => (
            <Campo
              key={campo.name}
              {...campo}
              type="number"
              step="0.25"
              defaultValue={valores[campo.name] ?? inicial}
              required
            />
          ))}
          <Campo
            etiqueta="Avisar cuando queden"
            ayuda="Unidades por medida. Con 0 no se avisa."
            name="stockMinimo"
            type="number"
            min={0}
            max={10000}
            defaultValue={valores.stockMinimo ?? 2}
            required
          />
        </div>
      )}
    </Formulario>
  );
}
