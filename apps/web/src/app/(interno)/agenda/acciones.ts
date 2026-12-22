"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aMinutos, type Cita, DIAS_SEMANA, type EstadoCita, minutosDe } from "@/lib/agenda";
import { api } from "@/lib/api";
import { diaDe, instanteDe } from "@/lib/fechas";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";

const id = encodeURIComponent;

/** Alta (sin `citaId`) y edición. */
export async function guardarCita(
  destino: { citaId?: string; pacienteId: string | null },
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(
    datos,
    "optometristaId",
    "dia",
    "hora",
    "duracion",
    "nombre",
    "telefono",
    "email",
    "motivo",
    "notas",
  );
  const { dia, hora, duracion, ...resto } = valores;
  let cita: Cita;
  try {
    cita = await api<Cita>(destino.citaId ? `/citas/${id(destino.citaId)}` : "/citas", {
      method: destino.citaId ? "PUT" : "POST",
      body: {
        ...resto,
        pacienteId: destino.pacienteId,
        inicio: instanteDe(dia, hora),
        duracion: Number(duracion),
      },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/agenda", "layout");
  if (destino.citaId) return { exito: "Cambios guardados." };
  redirect(`/agenda?dia=${diaDe(cita.inicio)}`);
}

export async function cambiarEstadoCita(
  citaId: string,
  estado: EstadoCita,
): Promise<Estado> {
  try {
    await api(`/citas/${id(citaId)}/estado`, { method: "PATCH", body: { estado } });
  } catch (error) {
    return estadoDeError(error);
  }
  revalidatePath("/agenda", "layout");
  refresh();
  return {};
}

export async function enlazarPaciente(
  citaId: string,
  pacienteId: string | null,
): Promise<Estado> {
  try {
    const cita = await api<Cita>(`/citas/${id(citaId)}`);
    await api(`/citas/${id(citaId)}`, {
      method: "PUT",
      body: {
        optometristaId: cita.optometristaId,
        nombre: cita.nombre,
        telefono: cita.telefono,
        email: cita.email,
        motivo: cita.motivo,
        notas: cita.notas,
        inicio: cita.inicio,
        duracion: minutosDe(cita),
        pacienteId,
      },
    });
  } catch (error) {
    return estadoDeError(error);
  }
  revalidatePath("/agenda", "layout");
  redirect(`/agenda/${citaId}`);
}

export async function guardarHorario(
  optometristaId: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const campos = DIAS_SEMANA.flatMap(([dia]) =>
    [1, 2].flatMap((tramo) => [`desde-${dia}-${tramo}`, `hasta-${dia}-${tramo}`]),
  );
  const valores = textos(datos, ...campos);
  const tramos = [];
  for (const [dia, nombre] of DIAS_SEMANA) {
    for (const tramo of [1, 2]) {
      const desde = valores[`desde-${dia}-${tramo}`];
      const hasta = valores[`hasta-${dia}-${tramo}`];
      if (!desde && !hasta) continue;
      if (!desde || !hasta) {
        return { error: `Falta una hora en el ${nombre.toLowerCase()}.`, valores };
      }
      tramos.push({ diaSemana: dia, desde: aMinutos(desde), hasta: aMinutos(hasta) });
    }
  }
  try {
    await api(`/agenda/horarios/${id(optometristaId)}`, { method: "PUT", body: { tramos } });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/agenda", "layout");
  return { exito: "Horario guardado.", valores };
}

export async function crearBloqueo(
  optometristaId: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "desde", "hasta", "motivo");
  let citas: number;
  try {
    ({ citasPendientes: citas } = await api<{ citasPendientes: number }>("/agenda/bloqueos", {
      method: "POST",
      body: { ...valores, hasta: valores.hasta || valores.desde, optometristaId },
    }));
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/agenda", "layout");
  return {
    exito:
      citas === 0
        ? "Días bloqueados."
        : `Días bloqueados. ${citas === 1 ? "Queda 1 cita" : `Quedan ${citas} citas`} en esas fechas: muévelas o cancélalas en la agenda.`,
  };
}

export async function borrarBloqueo(
  bloqueoId: string,
): Promise<Estado> {
  try {
    await api(`/agenda/bloqueos/${id(bloqueoId)}`, { method: "DELETE" });
  } catch (error) {
    return estadoDeError(error);
  }
  revalidatePath("/agenda", "layout");
  return {};
}
