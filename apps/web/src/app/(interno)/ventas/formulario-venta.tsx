"use client";

import { useState, useTransition } from "react";
import {
  AreaTexto,
  Aviso,
  Boton,
  Campo,
  Casilla,
  Etiqueta,
  Panel,
  Seleccion,
} from "@/componentes/ui";
import { nombreArticulo, rasgos, type Articulo } from "@/lib/articulos";
import { dioptria, soles, TIPOS_VISION, type TipoVision } from "@/lib/lunas";
import {
  sumar,
  USOS,
  type Ojo,
  type OpcionesLunas,
  type Servicio,
  type Uso,
} from "@/lib/ventas";
import {
  buscarArticulos,
  guardarVenta,
  opcionesDeLunas,
  type DatosVenta,
} from "./acciones";

export type Item = { id: string; nombre: string; precio: number; cantidad: number; stock?: number };

export type VentaInicial = {
  calidadId: string;
  ojos: Ojo[];
  precioUnitario: string;
  articulos: Item[];
  servicios: Item[];
  descuento: string;
  monturaPropia: string;
  observaciones: string;
};

export function FormularioVenta({
  ventaId,
  pacienteId,
  recetaId,
  opciones: opcionesIniciales,
  servicios,
  limiteDescuento,
  inicial,
}: {
  ventaId: string | null;
  pacienteId: string | null;
  recetaId: string | null;
  opciones: OpcionesLunas | null;
  servicios: Servicio[];
  /** Porcentaje que este usuario puede descontar. */
  limiteDescuento: number;
  inicial: VentaInicial;
}) {
  const [opciones, setOpciones] = useState(opcionesIniciales);
  const [calidadId, setCalidadId] = useState(inicial.calidadId);
  const [ojos, setOjos] = useState<Ojo[]>(inicial.ojos);
  const [precioManual, setPrecioManual] = useState(inicial.precioUnitario);
  const [articulos, setArticulos] = useState(inicial.articulos);
  const [elegidos, setElegidos] = useState(inicial.servicios);
  const [descuento, setDescuento] = useState(inicial.descuento);
  const [monturaPropia, setMonturaPropia] = useState(inicial.monturaPropia);
  const [observaciones, setObservaciones] = useState(inicial.observaciones);
  const [error, setError] = useState("");
  const [errorLunas, setErrorLunas] = useState("");
  const [cargando, cargar] = useTransition();
  const [guardando, guardar] = useTransition();

  const calidad = opciones?.calidades.find((c) => c.id === calidadId);
  const lunas = calidad?.ojos.filter((o) => ojos.includes(o.ojo)) ?? [];
  const faltaPrecio = lunas.some((l) => l.precio === null);
  const importeLunas = lunas.map((l) => Number(l.precio ?? precioManual) || 0);
  const subtotal = sumar([
    ...importeLunas,
    ...[...articulos, ...elegidos].map((i) => sumar(Array(i.cantidad).fill(i.precio))),
  ]);
  const total = sumar([subtotal, -(Number(descuento) || 0)]);
  const maximo = Math.round(subtotal * limiteDescuento) / 100;

  function cambiarLunas(tipoVision: TipoVision, uso: Uso) {
    cargar(async () => {
      const respuesta = await opcionesDeLunas(recetaId!, tipoVision, uso);
      if ("error" in respuesta) {
        setErrorLunas(respuesta.error);
      } else {
        setErrorLunas("");
        setOpciones(respuesta.opciones);
      }
    });
  }

  function enviar() {
    if (calidad && ojos.length === 0) {
      setError("Elige para qué ojo son las lunas, o marca «Sin lunas».");
      return;
    }
    const datos: DatosVenta = {
      pacienteId,
      recetaId,
      lunas:
        calidad && opciones
          ? {
              calidadId: calidad.id,
              tipoVision: opciones.tipoVision,
              uso: opciones.uso,
              ojos,
              precioUnitario: faltaPrecio ? Number(precioManual) || null : null,
            }
          : null,
      articulos: articulos.map(({ id, cantidad }) => ({ articuloId: id, cantidad })),
      servicios: elegidos.map(({ id, cantidad }) => ({ servicioId: id, cantidad })),
      descuento: Number(descuento) || 0,
      monturaPropia,
      observaciones,
    };
    guardar(async () => {
      const estado = await guardarVenta(ventaId, datos);
      if (estado?.error) setError(estado.error);
    });
  }

  const conCambios =
    calidadId !== inicial.calidadId ||
    articulos !== inicial.articulos ||
    elegidos !== inicial.servicios ||
    descuento !== inicial.descuento ||
    monturaPropia !== inicial.monturaPropia ||
    observaciones !== inicial.observaciones;

  return (
    <div
      data-sin-guardar={conCambios && !guardando ? "" : undefined}
      className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]"
    >
      <div className="flex min-w-0 flex-col gap-6">
        {opciones && (
          <Panel titulo="Lunas">
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Seleccion
                  etiqueta="Tipo de luna"
                  opciones={Object.entries(TIPOS_VISION)}
                  value={opciones.tipoVision}
                  disabled={cargando}
                  onChange={(e) => cambiarLunas(e.target.value as TipoVision, "LEJOS")}
                />
                {opciones.tipoVision === "MONOFOCAL" && (
                  <Seleccion
                    etiqueta="Para ver"
                    opciones={Object.entries(USOS)}
                    value={opciones.uso}
                    disabled={cargando}
                    onChange={(e) => cambiarLunas("MONOFOCAL", e.target.value as Uso)}
                  />
                )}
              </div>
              {errorLunas && <Aviso tipo="error">{errorLunas}</Aviso>}
              <div className="flex flex-wrap gap-x-8">
                {opciones.lunas.map((l) => (
                  <Casilla
                    key={l.ojo}
                    etiqueta={
                      <span className="tabular-nums">
                        <strong>{l.ojo}</strong> {dioptria(l.esfera)} / {dioptria(l.cilindro)}
                        {l.eje !== null && ` × ${l.eje}°`}
                        {l.adicion !== null && ` ad. ${dioptria(l.adicion)}`}
                      </span>
                    }
                    checked={ojos.includes(l.ojo)}
                    onChange={(e) =>
                      setOjos(
                        e.target.checked ? [...ojos, l.ojo] : ojos.filter((o) => o !== l.ojo),
                      )
                    }
                  />
                ))}
              </div>
              <fieldset>
                <legend className="mb-1.5 text-sm font-medium">Calidad</legend>
                <div className="flex flex-col gap-2">
                  {opciones.calidades.map((c) => (
                    <OpcionCalidad
                      key={c.id}
                      calidad={c}
                      ojos={ojos}
                      elegida={c.id === calidadId}
                      elegir={() => setCalidadId(c.id)}
                    />
                  ))}
                  <label className="flex min-h-11 items-center gap-3 px-3">
                    <input
                      type="radio"
                      name="calidad"
                      className="size-5 accent-marca"
                      checked={!calidad}
                      onChange={() => setCalidadId("")}
                    />
                    Sin lunas
                  </label>
                </div>
              </fieldset>
              {faltaPrecio && (
                <Campo
                  etiqueta="Precio por luna con IGV (S/)"
                  ayuda="Esta medida no está en la lista de precios."
                  type="number"
                  step="0.01"
                  min={0.01}
                  value={precioManual}
                  onChange={(e) => setPrecioManual(e.target.value)}
                />
              )}
            </div>
          </Panel>
        )}

        <Panel titulo="Monturas y accesorios">
          <BuscadorArticulos
            agregar={(a) =>
              setArticulos((lista) =>
                lista.some((i) => i.id === a.id)
                  ? lista.map((i) => (i.id === a.id ? { ...i, cantidad: i.cantidad + 1 } : i))
                  : [
                      ...lista,
                      {
                        id: a.id,
                        nombre: [nombreArticulo(a), rasgos(a)].filter(Boolean).join(", "),
                        precio: Number(a.precio),
                        cantidad: 1,
                        stock: a.stock,
                      },
                    ],
              )
            }
          />
          <Items items={articulos} cambiar={setArticulos} />
          {opciones && (
            <div className="mt-4">
              <Campo
                etiqueta="Montura del cliente (opcional)"
                ayuda="Si trae la suya, descríbela para el taller."
                value={monturaPropia}
                maxLength={120}
                onChange={(e) => setMonturaPropia(e.target.value)}
              />
            </div>
          )}
        </Panel>

        {servicios.length > 0 && (
          <Panel titulo="Servicios">
            <div className="flex flex-wrap gap-2">
              {servicios
                .filter((s) => !elegidos.some((e) => e.id === s.id))
                .map((s) => (
                  <Boton
                    key={s.id}
                    type="button"
                    variante="secundario"
                    onClick={() =>
                      setElegidos([
                        ...elegidos,
                        { id: s.id, nombre: s.nombre, precio: Number(s.precio), cantidad: 1 },
                      ])
                    }
                  >
                    Agregar {s.nombre.toLowerCase()}, {soles(s.precio)}
                  </Boton>
                ))}
            </div>
            <Items items={elegidos} cambiar={setElegidos} />
          </Panel>
        )}
      </div>

      <div className="lg:sticky lg:top-6">
        <Panel titulo="Total">
          <div className="flex flex-col gap-4">
            <p className="flex justify-between tabular-nums">
              <span className="text-tenue">Subtotal</span>
              {soles(subtotal)}
            </p>
            <Campo
              etiqueta="Descuento (S/)"
              ayuda={`Puedes descontar hasta ${limiteDescuento} %: ${soles(maximo)}.`}
              type="number"
              step="0.01"
              min={0}
              value={descuento}
              onChange={(e) => setDescuento(e.target.value)}
            />
            <p className="flex justify-between border-t border-linea pt-3 text-xl font-semibold tabular-nums">
              <span>Total</span>
              {soles(total)}
            </p>
            <AreaTexto
              etiqueta="Observaciones (opcional)"
              value={observaciones}
              maxLength={500}
              onChange={(e) => setObservaciones(e.target.value)}
            />
            {error && <Aviso tipo="error">{error}</Aviso>}
            <Boton type="button" data-guardar onClick={enviar} disabled={guardando || cargando}>
              {guardando ? "Un momento…" : "Guardar y continuar"}
            </Boton>
            <p className="text-sm text-tenue">
              Se guarda como cotización. En el siguiente paso puedes imprimirla o cobrarla.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function OpcionCalidad({
  calidad,
  ojos,
  elegida,
  elegir,
}: {
  calidad: OpcionesLunas["calidades"][number];
  ojos: Ojo[];
  elegida: boolean;
  elegir: () => void;
}) {
  const pedidos = calidad.ojos.filter((o) => ojos.includes(o.ojo));
  const alLaboratorio = pedidos.filter((o) => o.origen === "LABORATORIO");
  return (
    <label
      className={`flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-md border px-3 py-2 ${
        elegida ? "border-marca bg-marca-suave" : "border-linea"
      }`}
    >
      <input
        type="radio"
        name="calidad"
        className="size-5 accent-marca"
        checked={elegida}
        onChange={elegir}
      />
      <span className="flex-1 font-medium">{calidad.nombre}</span>
      {alLaboratorio.length === 0 ? (
        <Etiqueta tono="exito">En stock</Etiqueta>
      ) : (
        <Etiqueta tono="alerta">
          {alLaboratorio.length === pedidos.length
            ? "Pedir al laboratorio"
            : `${alLaboratorio[0].ojo} al laboratorio`}
        </Etiqueta>
      )}
      <span className="tabular-nums">
        {pedidos.some((o) => o.precio === null)
          ? "Sin precio de lista"
          : soles(sumar(pedidos.map((o) => o.precio!)))}
      </span>
    </label>
  );
}

function BuscadorArticulos({ agregar }: { agregar: (articulo: Articulo) => void }) {
  const [texto, setTexto] = useState("");
  const [hallados, setHallados] = useState<Articulo[] | null>(null);
  const [buscando, buscar] = useTransition();

  function buscarAhora() {
    const codigo = texto.trim();
    if (!codigo) return;
    buscar(async () => {
      const articulos = await buscarArticulos(codigo);
      const exacto = articulos.find(
        (a) => a.codigoBarras.toLowerCase() === codigo.toLowerCase(),
      );
      // Al escanear un código, el artículo se agrega sin más pasos.
      if (exacto) {
        agregar(exacto);
        setTexto("");
        setHallados(null);
      } else {
        setHallados(articulos);
      }
    });
  }

  return (
    <div>
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <Campo
            etiqueta="Escanea el código, o busca por marca, modelo o color"
            type="search"
            value={texto}
            maxLength={100}
            autoComplete="off"
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                buscarAhora();
              }
            }}
          />
        </div>
        <Boton type="button" variante="secundario" onClick={buscarAhora} disabled={buscando}>
          {buscando ? "Buscando…" : "Buscar"}
        </Boton>
      </div>
      {hallados?.length === 0 && (
        <p className="mt-3 text-tenue">Ningún artículo a la venta coincide.</p>
      )}
      {hallados && hallados.length > 0 && (
        <ul className="mt-3 max-h-80 divide-y divide-linea overflow-y-auto rounded-md border border-linea">
          {hallados.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                disabled={a.stock === 0}
                onClick={() => {
                  agregar(a);
                  setTexto("");
                  setHallados(null);
                }}
                className="flex min-h-11 w-full flex-wrap items-center gap-x-3 px-3 py-2 text-left hover:bg-marca-suave disabled:opacity-60"
              >
                <span className="flex-1">
                  <span className="font-medium">{nombreArticulo(a)}</span>{" "}
                  <span className="text-sm text-tenue">{rasgos(a)}</span>
                </span>
                <span className="text-sm text-tenue">
                  {a.stock === 0 ? "Agotado" : `Hay ${a.stock}`}
                </span>
                <span className="tabular-nums">{soles(a.precio)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Items({ items, cambiar }: { items: Item[]; cambiar: (items: Item[]) => void }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-4 divide-y divide-linea">
      {items.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center gap-3 py-2">
          <span className="min-w-40 flex-1">
            {item.nombre}
            {item.stock !== undefined && item.cantidad > item.stock && (
              <span className="block text-sm text-error">
                {item.stock === 0 ? "No queda ninguno." : `Solo hay ${item.stock}.`}
              </span>
            )}
          </span>
          <input
            type="number"
            min={1}
            max={100}
            aria-label={`Cantidad de ${item.nombre}`}
            className="min-h-11 w-20 rounded-md border border-linea px-3"
            value={item.cantidad}
            onChange={(e) =>
              cambiar(
                items.map((i) =>
                  i.id === item.id
                    ? { ...i, cantidad: Math.min(100, Math.max(1, Math.trunc(Number(e.target.value)) || 1)) }
                    : i,
                ),
              )
            }
          />
          <span className="w-24 text-right tabular-nums">
            {soles(sumar(Array(item.cantidad).fill(item.precio)))}
          </span>
          <Boton
            type="button"
            variante="secundario"
            aria-label={`Quitar ${item.nombre}`}
            onClick={() => cambiar(items.filter((i) => i.id !== item.id))}
          >
            Quitar
          </Boton>
        </li>
      ))}
    </ul>
  );
}
