"use client";

import { useState } from "react";
import { Formulario } from "@/componentes/formulario";
import { Campo, Casilla, Seleccion } from "@/componentes/ui";
import { TIPOS_ARTICULO, type Articulo, type TipoArticulo } from "@/lib/articulos";
import { guardarArticulo } from "./acciones";

export function FormularioArticulo({ articulo }: { articulo?: Articulo }) {
  const [tipo, setTipo] = useState<TipoArticulo>(articulo?.tipo ?? "MONTURA");
  return (
    <Formulario
      accion={guardarArticulo.bind(null, articulo?.id ?? null)}
      enviar={articulo ? "Guardar cambios" : "Registrar"}
    >
      {(valores) => (
        <>
          {!articulo && (
            <Seleccion
              etiqueta="Qué es"
              name="tipo"
              opciones={Object.entries(TIPOS_ARTICULO)}
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoArticulo)}
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta="Marca"
              name="marca"
              defaultValue={valores.marca ?? articulo?.marca}
              maxLength={60}
              required
            />
            <Campo
              etiqueta={tipo === "ACCESORIO" ? "Producto" : "Modelo"}
              name="modelo"
              placeholder={tipo === "ACCESORIO" ? "Estuche rígido, líquido 120 ml…" : undefined}
              defaultValue={valores.modelo ?? articulo?.modelo}
              maxLength={80}
              required
            />
            <Campo
              etiqueta="Color (opcional)"
              name="color"
              defaultValue={valores.color ?? articulo?.color ?? ""}
              maxLength={40}
            />
            {tipo === "MONTURA" && (
              <>
                <Campo
                  etiqueta="Material (opcional)"
                  name="material"
                  placeholder="Acetato, metal, TR90…"
                  defaultValue={valores.material ?? articulo?.material ?? ""}
                  maxLength={40}
                />
                <Campo
                  etiqueta="Talla (opcional)"
                  ayuda="Calibre, puente y varilla."
                  name="talla"
                  placeholder="52-18-140"
                  defaultValue={valores.talla ?? articulo?.talla ?? ""}
                  maxLength={30}
                />
              </>
            )}
            {tipo === "LENTE_CONTACTO" && (
              <Campo
                etiqueta="Graduación (opcional)"
                name="graduacion"
                placeholder="-2.00, BC 8.6"
                defaultValue={valores.graduacion ?? articulo?.graduacion ?? ""}
                maxLength={60}
              />
            )}
            <Campo
              etiqueta="Código de barras"
              ayuda="Escanéalo, o déjalo vacío y el sistema asigna uno."
              name="codigoBarras"
              defaultValue={valores.codigoBarras ?? articulo?.codigoBarras}
              maxLength={30}
              autoComplete="off"
              // El lector termina con Enter: que no envíe el formulario a medias.
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
            />
            <Campo
              etiqueta="Precio de venta con IGV (S/)"
              name="precio"
              type="number"
              step="0.01"
              min={0}
              max={100000}
              defaultValue={valores.precio ?? articulo?.precio}
              required
            />
            <Campo
              etiqueta="Avisar cuando queden"
              ayuda="Con 0 no se avisa."
              name="stockMinimo"
              type="number"
              min={0}
              max={10000}
              defaultValue={valores.stockMinimo ?? articulo?.stockMinimo ?? 0}
            />
          </div>
          {articulo ? (
            <Casilla
              etiqueta="Está a la venta"
              name="activo"
              defaultChecked={valores.activo ? valores.activo === "on" : articulo.activo}
            />
          ) : (
            tipo !== "MONTURA" && (
              <Casilla
                key={tipo}
                etiqueta="Llevar por lote y fecha de vencimiento"
                name="porLote"
                defaultChecked={tipo === "LENTE_CONTACTO"}
              />
            )
          )}
        </>
      )}
    </Formulario>
  );
}
