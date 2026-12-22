"use client";

import { useState } from "react";
import { Formulario } from "@/componentes/formulario";
import { Campo, Casilla, Seleccion } from "@/componentes/ui";
import { soles } from "@/lib/lunas";
import { TIPOS_DEVOLUCION, type Laboratorio, type Venta } from "@/lib/ventas";
import {
  anularVenta,
  confirmarVenta,
  registrarDevolucion,
  registrarPagos,
} from "../acciones";
import { CampoReembolso, CamposOrden, CamposPago } from "../campos";

export function Confirmar({
  venta,
  laboratorios,
  hoy,
}: {
  venta: Venta;
  laboratorios: Laboratorio[];
  hoy: string;
}) {
  const alLaboratorio = venta.lunas.filter((l) => l.origen === "LABORATORIO");
  return (
    <Formulario
      accion={confirmarVenta.bind(null, venta.id)}
      enviar={
        venta.lunas.length > 0 ? "Confirmar venta y crear la orden" : "Confirmar venta"
      }
    >
      {(valores) => (
        <>
          {alLaboratorio.map(({ ojo }) => (
            <Casilla
              key={ojo}
              name="laboratorio"
              value={ojo}
              etiqueta={`No hay stock de la luna ${ojo}: pedirla al laboratorio`}
              required
            />
          ))}
          {venta.lunas.length > 0 && (
            <CamposOrden laboratorios={laboratorios} hoy={hoy} valores={valores} />
          )}
          <CamposPago porCobrar={venta.total} valores={valores} />
        </>
      )}
    </Formulario>
  );
}

export function Cobrar({ venta }: { venta: Venta }) {
  return (
    <Formulario accion={registrarPagos.bind(null, venta.id)} enviar="Registrar pago">
      {(valores) => (
        // La clave vacía los importes después de cada pago.
        <CamposPago key={venta.saldo} porCobrar={venta.saldo} valores={valores} />
      )}
    </Formulario>
  );
}

export function Anular({ venta }: { venta: Venta }) {
  const pagado = Number(venta.pagado) > 0;
  return (
    <Formulario
      accion={anularVenta.bind(null, venta.id)}
      enviar={venta.estado === "COTIZACION" ? "Anular cotización" : "Anular venta"}
      variante="secundario"
    >
      {(valores) => (
        <>
          {venta.estado !== "COTIZACION" && (
            <p>
              Vuelven al stock los artículos y las lunas que aún no se cortaron
              {pagado && `, y se devuelven ${soles(venta.pagado)} al cliente`}.
            </p>
          )}
          <Campo
            etiqueta="Motivo"
            name="motivo"
            defaultValue={valores.motivo}
            minLength={3}
            maxLength={200}
            required
          />
          {pagado && <CampoReembolso valores={valores} />}
        </>
      )}
    </Formulario>
  );
}

export function Devolver({
  venta,
  laboratorios,
  hoy,
}: {
  venta: Venta;
  laboratorios: Laboratorio[];
  hoy: string;
}) {
  const [tipo, setTipo] = useState<keyof typeof TIPOS_DEVOLUCION>("DEVOLUCION");
  const [elegidas, setElegidas] = useState<string[]>([]);
  const garantia = tipo === "GARANTIA";
  const lineas = venta.lineas.filter(
    (l) => l.cantidad > l.devueltas && !(garantia && l.tipo === "SERVICIO"),
  );
  const conLunas =
    garantia && lineas.some((l) => l.tipo === "LUNA" && elegidas.includes(l.id));
  return (
    <Formulario
      accion={registrarDevolucion.bind(null, venta.id)}
      enviar={garantia ? "Registrar garantía" : "Registrar devolución"}
      variante="secundario"
    >
      {(valores) => (
        <>
          <Seleccion
            etiqueta="Qué pasó"
            name="tipo"
            opciones={[
              ["DEVOLUCION", "El cliente devuelve y se le reconoce el importe"],
              ["GARANTIA", "Se le repone sin costo por garantía"],
            ]}
            value={tipo}
            onChange={(e) => setTipo(e.target.value as typeof tipo)}
          />
          <fieldset>
            <legend className="text-sm font-medium">
              {garantia ? "Qué se repone" : "Qué devuelve"}
            </legend>
            {lineas.map((l) => {
              const quedan = l.cantidad - l.devueltas;
              const elegida = elegidas.includes(l.id);
              return (
                <div key={l.id}>
                  <Casilla
                    etiqueta={l.descripcion}
                    name="linea"
                    value={l.id}
                    checked={elegida}
                    onChange={(e) =>
                      setElegidas(
                        e.target.checked
                          ? [...elegidas, l.id]
                          : elegidas.filter((id) => id !== l.id),
                      )
                    }
                  />
                  {elegida && (
                    <div className="flex flex-wrap items-end gap-x-6 gap-y-2 pb-2 pl-8">
                      {quedan > 1 && (
                        <Campo
                          etiqueta={`Cantidad (hasta ${quedan})`}
                          name={`cantidad:${l.id}`}
                          type="number"
                          min={1}
                          max={quedan}
                          defaultValue={1}
                          required
                        />
                      )}
                      {!garantia && l.tipo === "ARTICULO" && (
                        <Casilla
                          etiqueta="Está en buen estado y vuelve al stock"
                          name={`reingresa:${l.id}`}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </fieldset>
          <Campo
            etiqueta="Motivo"
            name="motivo"
            defaultValue={valores.motivo}
            minLength={3}
            maxLength={200}
            required
          />
          {conLunas && (
            <>
              <CamposOrden laboratorios={laboratorios} hoy={hoy} valores={valores} />
              <Casilla
                etiqueta="Si no hay stock, pedir las lunas al laboratorio"
                name="aceptaLaboratorio"
                defaultChecked
              />
            </>
          )}
          {!garantia && Number(venta.pagado) > 0 && <CampoReembolso valores={valores} />}
        </>
      )}
    </Formulario>
  );
}
