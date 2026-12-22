"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { ArticuloDetalle } from "@/lib/articulos";
import { TIPOS_MOVIMIENTO, type Proveedor } from "@/lib/lunas";
import { contarArticulo, ingresarArticulo, retirarArticulo } from "../acciones";

const SALIDAS = (["ROTURA", "MERMA", "GARANTIA"] as const).map((tipo): [string, string] => [
  tipo,
  tipo === "ROTURA" ? "Rotura" : TIPOS_MOVIMIENTO[tipo],
]);

const lotesDe = ({ lotes }: ArticuloDetalle) =>
  lotes.map((l): [string, string] => [l.id, `${l.codigo} (hay ${l.stock})`]);

export function Ingreso({
  articulo,
  proveedores,
}: {
  articulo: ArticuloDetalle;
  proveedores: Proveedor[];
}) {
  return (
    <Formulario accion={ingresarArticulo.bind(null, articulo.id)} enviar="Registrar ingreso">
      {(valores) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta="Unidades"
              name="cantidad"
              type="number"
              min={1}
              max={10000}
              defaultValue={valores.cantidad}
              required
            />
            <Campo
              etiqueta="Costo por unidad (S/)"
              name="costoUnitario"
              type="number"
              step="0.01"
              min={0}
              max={100000}
              defaultValue={valores.costoUnitario}
              required
            />
            {articulo.porLote && (
              <>
                <Campo
                  etiqueta="Lote"
                  name="lote"
                  defaultValue={valores.lote}
                  maxLength={40}
                  required
                />
                <Campo
                  etiqueta="Vence"
                  name="vence"
                  type="date"
                  defaultValue={valores.vence}
                  required
                />
              </>
            )}
            <Seleccion
              etiqueta="Proveedor"
              name="proveedorId"
              vacio="Elige un proveedor"
              opciones={[
                ...proveedores.map((p): [string, string] => [p.id, p.razonSocial]),
                ["inicial", "Ninguno: es el inventario inicial"],
              ]}
              defaultValue={valores.proveedorId ?? ""}
              required
            />
            <Campo
              etiqueta="Factura, boleta o guía"
              ayuda="Obligatorio si hay proveedor."
              name="documento"
              defaultValue={valores.documento}
              maxLength={60}
              autoComplete="off"
            />
          </div>
        </>
      )}
    </Formulario>
  );
}

export function Salida({ articulo }: { articulo: ArticuloDetalle }) {
  if (articulo.stock === 0) return <p className="text-tenue">No quedan unidades que retirar.</p>;
  return (
    <Formulario
      accion={retirarArticulo.bind(null, articulo.id)}
      enviar="Registrar salida"
      variante="secundario"
    >
      {(valores) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Seleccion
              etiqueta="Razón"
              name="tipo"
              opciones={SALIDAS}
              defaultValue={valores.tipo ?? "ROTURA"}
            />
            <Campo
              etiqueta="Unidades"
              name="cantidad"
              type="number"
              min={1}
              max={articulo.stock}
              defaultValue={valores.cantidad ?? 1}
              required
            />
            {articulo.porLote && (
              <Seleccion
                etiqueta="Lote"
                name="loteId"
                opciones={lotesDe(articulo)}
                defaultValue={valores.loteId ?? articulo.lotes[0]?.id}
              />
            )}
          </div>
          <Campo
            etiqueta="Motivo"
            name="motivo"
            defaultValue={valores.motivo}
            minLength={3}
            maxLength={200}
            required
          />
        </>
      )}
    </Formulario>
  );
}

export function Conteo({ articulo }: { articulo: ArticuloDetalle }) {
  if (articulo.porLote && articulo.lotes.length === 0) {
    return <p className="text-tenue">No hay lotes con unidades que contar.</p>;
  }
  return (
    <Formulario
      accion={contarArticulo.bind(null, articulo.id)}
      enviar="Guardar conteo"
      variante="secundario"
    >
      {(valores) => (
        <div className="grid gap-4 sm:grid-cols-2">
          {articulo.porLote && (
            <Seleccion
              etiqueta="Lote"
              name="loteId"
              opciones={lotesDe(articulo)}
              defaultValue={valores.loteId ?? articulo.lotes[0]?.id}
            />
          )}
          <Campo
            etiqueta="Unidades encontradas"
            ayuda="La diferencia con el sistema pasa al kardex."
            name="contado"
            type="number"
            min={0}
            max={100000}
            defaultValue={valores.contado}
            required
          />
        </div>
      )}
    </Formulario>
  );
}
