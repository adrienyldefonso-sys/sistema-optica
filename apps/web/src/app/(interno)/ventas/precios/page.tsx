import { Formulario } from "@/componentes/formulario";
import { Campo, Casilla, Panel, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { soles, TIPOS_VISION, type Calidad } from "@/lib/lunas";
import { ROLES } from "@/lib/tipos";
import { exigirPermiso, puede } from "@/lib/usuario";
import type { Precios } from "@/lib/ventas";
import { borrarPrecioLuna, guardarLimite, guardarServicio } from "../acciones";
import { FormularioPrecio } from "./formulario-precio";

export default async function ListaDePrecios() {
  const usuario = await exigirPermiso("ventas");
  const gestiona = puede(usuario, "inventario", "gestionar");
  const [{ lunas, servicios, limites }, calidades] = await Promise.all([
    api<Precios>("/precios"),
    api<Calidad[]>("/inventario/calidades"),
  ]);
  return (
    <>
      <Titulo>Lista de precios</Titulo>
      <div className="flex flex-col gap-6">
        <section>
          <h2 className="mb-1 text-lg font-semibold">Lunas</h2>
          <p className="mb-3 text-tenue">
            Precio por luna, no por par, con IGV. Cada medida toma el precio más bajo de los
            tramos que la cubren.
          </p>
          {lunas.length === 0 ? (
            <p>Aún no hay precios: al vender, el vendedor escribe el de cada luna.</p>
          ) : (
            <Tabla
              columnas={[
                "Calidad",
                "Tipo",
                "Hasta",
                "Precio por luna",
                ...(gestiona ? ["Acciones"] : []),
              ]}
            >
              {lunas.map((p) => (
                <tr key={p.id}>
                  <td>{p.calidad.nombre}</td>
                  <td>{TIPOS_VISION[p.tipoVision]}</td>
                  <td className="whitespace-nowrap tabular-nums">
                    Esf ±{Number(p.esferaHasta).toFixed(2)}, cil -
                    {Number(p.cilindroHasta).toFixed(2)}
                  </td>
                  <td className="whitespace-nowrap tabular-nums">{soles(p.precio)}</td>
                  {gestiona && (
                    <td>
                      <Formulario
                        accion={borrarPrecioLuna.bind(null, p.id)}
                        enviar="Quitar"
                        variante="secundario"
                      />
                    </td>
                  )}
                </tr>
              ))}
            </Tabla>
          )}
        </section>
        {gestiona && (
          <Panel titulo="Agregar o cambiar un precio de luna">
            <FormularioPrecio calidades={calidades.filter((c) => c.activa)} />
          </Panel>
        )}
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Panel titulo="Servicios">
            {gestiona ? (
              <div className="flex flex-col gap-6 divide-y divide-linea [&>*+*]:pt-6">
                {servicios.map((s) => (
                  <Formulario
                    key={s.id}
                    accion={guardarServicio.bind(null, s.id)}
                    enviar="Guardar"
                    variante="secundario"
                  >
                    <CamposServicio {...s} />
                    <Casilla etiqueta="Se ofrece" name="activo" defaultChecked={s.activo} />
                  </Formulario>
                ))}
                <Formulario accion={guardarServicio.bind(null, null)} enviar="Agregar servicio">
                  <CamposServicio />
                </Formulario>
              </div>
            ) : servicios.length === 0 ? (
              <p className="text-tenue">Aún no hay servicios.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {servicios
                  .filter((s) => s.activo)
                  .map((s) => (
                    <li key={s.id} className="flex justify-between gap-4">
                      {s.nombre}
                      <span className="tabular-nums">{soles(s.precio)}</span>
                    </li>
                  ))}
              </ul>
            )}
          </Panel>
          <Panel titulo="Descuento máximo sin autorización">
            {limites
              .filter((l) => l.rol === "VENDEDOR")
              .map((l) =>
                gestiona ? (
                  <Formulario
                    key={l.rol}
                    accion={guardarLimite.bind(null, l.rol)}
                    enviar="Guardar"
                    variante="secundario"
                  >
                    <Campo
                      etiqueta={`${ROLES[l.rol]} (%)`}
                      ayuda="Para uno mayor, el administrador lo pone en la cotización."
                      name="porcentaje"
                      type="number"
                      step="0.01"
                      min={0}
                      max={100}
                      defaultValue={l.porcentaje}
                      required
                    />
                  </Formulario>
                ) : (
                  <p key={l.rol}>
                    {ROLES[l.rol]}: {Number(l.porcentaje)} %. Para uno mayor, el administrador lo
                    pone en la cotización.
                  </p>
                ),
              )}
          </Panel>
        </div>
      </div>
    </>
  );
}

function CamposServicio({ nombre, precio }: { nombre?: string; precio?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
      <Campo
        etiqueta="Servicio"
        name="nombre"
        placeholder="Examen de la vista"
        defaultValue={nombre}
        minLength={2}
        maxLength={80}
        required
      />
      <Campo
        etiqueta="Precio (S/)"
        name="precio"
        type="number"
        step="0.01"
        min={0}
        defaultValue={precio}
        required
      />
    </div>
  );
}
