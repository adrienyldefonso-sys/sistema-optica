"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import {
  ANTECEDENTES_TEXTO,
  CONDICIONES,
  type Consulta,
  type Paciente,
  type Receta,
} from "@/lib/clinica";
import { edad } from "@/lib/fechas";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";

const id = encodeURIComponent;

const CAMPOS = [
  "tipoDocumento",
  "numeroDocumento",
  "nombres",
  "apellidos",
  "fechaNacimiento",
  "telefono",
  "email",
  "direccion",
  "ocupacion",
];
const CAMPOS_APODERADO = [
  "apoderadoTipoDocumento",
  "apoderadoNumeroDocumento",
  "apoderadoNombres",
  "apoderadoApellidos",
  "apoderadoTelefono",
  "parentesco",
];

/** Alta (sin `pacienteId`) y edición. */
export async function guardarPaciente(
  pacienteId: string | null,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, ...CAMPOS, ...CAMPOS_APODERADO, "consentimiento");
  const esMenor = valores.fechaNacimiento !== "" && edad(valores.fechaNacimiento) < 18;
  const body = {
    ...Object.fromEntries(CAMPOS.map((campo) => [campo, valores[campo]])),
    consentimiento: valores.consentimiento === "on",
    apoderado: esMenor
      ? {
          tipoDocumento: valores.apoderadoTipoDocumento,
          numeroDocumento: valores.apoderadoNumeroDocumento,
          nombres: valores.apoderadoNombres,
          apellidos: valores.apoderadoApellidos,
          telefono: valores.apoderadoTelefono,
          parentesco: valores.parentesco,
        }
      : null,
  };
  let paciente: Paciente;
  try {
    paciente = await api<Paciente>(pacienteId ? `/pacientes/${id(pacienteId)}` : "/pacientes", {
      method: pacienteId ? "PUT" : "POST",
      body,
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/pacientes", "layout");
  redirect(`/pacientes/${paciente.id}`);
}

export async function guardarAntecedentes(
  pacienteId: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const condiciones = Object.keys(CONDICIONES);
  const valores = textos(datos, ...condiciones, ...Object.keys(ANTECEDENTES_TEXTO));
  const marcadas = Object.fromEntries(condiciones.map((c) => [c, valores[c] === "on"]));
  try {
    await api(`/pacientes/${id(pacienteId)}/antecedentes`, {
      method: "PUT",
      body: { ...valores, ...marcadas },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/pacientes", "layout");
  redirect(`/pacientes/${pacienteId}`);
}

/** Alta (sin `consultaId`) y edición. */
export async function guardarConsulta(
  pacienteId: string,
  consultaId: string | null,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(
    datos,
    "motivo",
    "examen",
    "diagnostico",
    "odSin",
    "odCon",
    "oiSin",
    "oiCon",
  );
  const { odSin, odCon, oiSin, oiCon, ...resto } = valores;
  let consulta: Consulta;
  try {
    consulta = await api<Consulta>(
      consultaId ? `/consultas/${id(consultaId)}` : `/pacientes/${id(pacienteId)}/consultas`,
      {
        method: consultaId ? "PUT" : "POST",
        body: {
          ...resto,
          agudezaVisual: {
            od: { sinCorreccion: odSin, conCorreccion: odCon },
            oi: { sinCorreccion: oiSin, conCorreccion: oiCon },
          },
        },
      },
    );
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/pacientes", "layout");
  redirect(`/pacientes/${pacienteId}/consultas/${consulta.id}`);
}

const CAMPOS_RECETA = [
  "tipoVision",
  "dipLejos",
  "dipCerca",
  "alturaMontaje",
  "fecha",
  "vence",
  "externa",
  "especialistaExterno",
  "observaciones",
];

/** Alta (sin `recetaId`) y edición. */
export async function guardarReceta(
  destino: { pacienteId: string; consultaId?: string; recetaId?: string },
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, ...CAMPOS_RECETA);
  const numero = (campo: string) => {
    const texto = String(datos.get(campo) ?? "").trim();
    return texto === "" ? null : Number(texto);
  };
  const ojo = (lado: "od" | "oi") => ({
    esfera: numero(`${lado}Esfera`),
    cilindro: numero(`${lado}Cilindro`) ?? 0,
    eje: numero(`${lado}Eje`),
    adicion: numero(`${lado}Adicion`),
    prisma: numero(`${lado}Prisma`),
    base: String(datos.get(`${lado}Base`) ?? "") || null,
    agudeza: String(datos.get(`${lado}Agudeza`) ?? ""),
  });
  const externa = valores.externa === "on";
  const consulta = destino.consultaId ? `?consultaId=${id(destino.consultaId)}` : "";
  let receta: Receta;
  try {
    receta = await api<Receta>(
      destino.recetaId
        ? `/recetas/${id(destino.recetaId)}`
        : `/pacientes/${id(destino.pacienteId)}/recetas${consulta}`,
      {
        method: destino.recetaId ? "PUT" : "POST",
        body: {
          od: ojo("od"),
          oi: ojo("oi"),
          tipoVision: valores.tipoVision,
          dipLejos: numero("dipLejos"),
          dipCerca: numero("dipCerca"),
          alturaMontaje: numero("alturaMontaje"),
          fecha: externa ? valores.fecha : undefined,
          vence: valores.vence || undefined,
          externa,
          especialistaExterno: valores.especialistaExterno,
          observaciones: valores.observaciones,
        },
      },
    );
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/", "layout");
  redirect(`/recetas/${receta.id}`);
}

export async function subirArchivo(
  pacienteId: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "categoria");
  const body = new FormData();
  body.set("categoria", valores.categoria);
  body.set("archivo", datos.get("archivo") ?? "");
  try {
    await api(`/pacientes/${id(pacienteId)}/archivos`, { method: "POST", body });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/pacientes", "layout");
  return { exito: "Archivo guardado." };
}

export async function borrarArchivo(archivoId: string): Promise<Estado> {
  try {
    await api(`/archivos/${id(archivoId)}`, { method: "DELETE" });
  } catch (error) {
    return estadoDeError(error);
  }
  revalidatePath("/pacientes", "layout");
  return {};
}
