"use client";

import { useState } from "react";
import { Formulario } from "@/componentes/formulario";
import { AreaTexto, Aviso, Boton, Campo, Casilla, Seleccion } from "@/componentes/ui";
import { BASES, dioptrias, type Receta, TIPOS_VISION } from "@/lib/clinica";
import { unAnioDespues } from "@/lib/fechas";
import { guardarReceta } from "../pacientes/acciones";

/** Alta (sin `receta`) y edición. `hoy` llega del servidor, en hora de Perú. */
export function FormularioReceta({
  destino,
  hoy,
  receta,
}: {
  destino: { pacienteId: string; consultaId?: string; recetaId?: string };
  hoy: string;
  receta?: Receta;
}) {
  const [externa, setExterna] = useState(receta?.externa ?? false);
  const [fecha, setFecha] = useState(receta?.fecha.slice(0, 10) ?? hoy);
  const [vence, setVence] = useState(receta?.vence.slice(0, 10) ?? unAnioDespues(hoy));
  return (
    <Formulario
      accion={guardarReceta.bind(null, destino)}
      enviar={receta ? "Guardar cambios" : "Guardar receta"}
    >
      {(valores) => (
        <>
          <Ojo nombre="Ojo derecho (OD)" ojo="od" receta={receta} />
          <Ojo nombre="Ojo izquierdo (OI)" ojo="oi" receta={receta} />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Seleccion
              etiqueta="Tipo de visión"
              name="tipoVision"
              opciones={Object.entries(TIPOS_VISION)}
              defaultValue={valores.tipoVision ?? receta?.tipoVision ?? "MONOFOCAL"}
            />
            <Milimetros
              etiqueta="DIP lejos (mm)"
              name="dipLejos"
              min={40}
              max={80}
              defaultValue={valores.dipLejos ?? receta?.dipLejos ?? ""}
            />
            <Milimetros
              etiqueta="DIP cerca (mm)"
              name="dipCerca"
              min={40}
              max={80}
              defaultValue={valores.dipCerca ?? receta?.dipCerca ?? ""}
            />
            <Milimetros
              etiqueta="Altura (mm)"
              name="alturaMontaje"
              min={8}
              max={40}
              defaultValue={valores.alturaMontaje ?? receta?.alturaMontaje ?? ""}
            />
          </div>
          <Casilla
            etiqueta="Es una receta externa, de otro especialista"
            name="externa"
            checked={externa}
            onChange={(e) => setExterna(e.target.checked)}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            {externa && (
              <>
                <Campo
                  etiqueta="Especialista que la emitió"
                  name="especialistaExterno"
                  defaultValue={valores.especialistaExterno ?? receta?.especialistaExterno ?? ""}
                  maxLength={120}
                  autoComplete="off"
                  required
                />
                <Campo
                  etiqueta="Fecha de la receta"
                  name="fecha"
                  type="date"
                  max={hoy}
                  value={fecha}
                  onChange={({ target }) => {
                    setFecha(target.value);
                    if (target.value) setVence(unAnioDespues(target.value));
                  }}
                  required
                />
              </>
            )}
            <Campo
              etiqueta="Vencimiento sugerido"
              name="vence"
              type="date"
              value={vence}
              onChange={(e) => setVence(e.target.value)}
            />
          </div>
          <AreaTexto
            etiqueta="Observaciones"
            ayuda="Salen impresas en la receta."
            name="observaciones"
            defaultValue={valores.observaciones ?? receta?.observaciones ?? ""}
            maxLength={600}
          />
        </>
      )}
    </Formulario>
  );
}

function Milimetros(props: React.ComponentProps<typeof Campo>) {
  return <Campo type="number" step={0.5} inputMode="decimal" {...props} />;
}

const CAMPOS_OJO = ["Esfera", "Cilindro", "Eje", "Adicion", "Prisma", "Base", "Agudeza"] as const;
type CampoOjo = (typeof CAMPOS_OJO)[number];

function Ojo({ nombre, ojo, receta }: { nombre: string; ojo: "od" | "oi"; receta?: Receta }) {
  const [valores, setValores] = useState(
    () =>
      Object.fromEntries(
        CAMPOS_OJO.map((campo) => [campo, String(receta?.[`${ojo}${campo}`] ?? "")]),
      ) as Record<CampoOjo, string>,
  );
  const cambiar = (nuevos: Partial<typeof valores>) => setValores({ ...valores, ...nuevos });
  const campo = (nombreCampo: CampoOjo) => ({
    name: `${ojo}${nombreCampo}`,
    value: valores[nombreCampo],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      cambiar({ [nombreCampo]: e.target.value }),
  });
  const cuarto = { type: "number", step: 0.25 } as const;
  const cilindro = Number(valores.Cilindro);

  /** La misma graduación escrita con cilindro negativo. */
  function transponer() {
    const eje = Number(valores.Eje);
    cambiar({
      Esfera: String(Number(valores.Esfera) + cilindro),
      Cilindro: String(-cilindro),
      Eje: valores.Eje === "" ? "" : String(eje > 90 ? eje - 90 : eje + 90),
    });
  }

  return (
    <fieldset className="rounded-md border border-linea p-4">
      <legend className="px-1 font-medium">{nombre}</legend>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
        <Campo etiqueta="Esfera" {...cuarto} min={-30} max={30} {...campo("Esfera")} required />
        <Campo etiqueta="Cilindro" {...cuarto} min={-10} max={10} {...campo("Cilindro")} />
        <Campo
          etiqueta="Eje"
          type="number"
          min={0}
          max={180}
          {...campo("Eje")}
          required={cilindro !== 0}
        />
        <Campo etiqueta="Adición" {...cuarto} min={0.25} max={4} {...campo("Adicion")} />
        <Campo etiqueta="Prisma" {...cuarto} min={0.25} max={20} {...campo("Prisma")} />
        <SelectorBase {...campo("Base")} required={valores.Prisma !== ""} />
        <Campo etiqueta="A. V." placeholder="20/20" maxLength={20} {...campo("Agudeza")} />
      </div>
      {cilindro > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Aviso tipo="error">
            El cilindro {dioptrias(cilindro)} está en positivo y aquí se guarda en negativo.
          </Aviso>
          <Boton
            type="button"
            variante="secundario"
            onClick={transponer}
            disabled={valores.Esfera === ""}
          >
            Transponer
          </Boton>
        </div>
      )}
    </fieldset>
  );
}

/** Como `Seleccion`, pero controlado. */
function SelectorBase(props: React.ComponentProps<"select">) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">Base</span>
      <select
        className="min-h-11 w-full rounded-md border border-linea bg-white px-3 text-base"
        {...props}
      >
        <option value="">—</option>
        {Object.entries(BASES).map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </select>
    </label>
  );
}
