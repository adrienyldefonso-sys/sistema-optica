const formato = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Lima",
});

export const fechaHora = (iso: string) => formato.format(new Date(iso));

const formatoDia = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });
const diaEnLima = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" });

/** Días de calendario (nacimiento, fecha de receta), que la API manda como medianoche UTC. */
export const fechaDia = (iso: string) => formatoDia.format(new Date(iso));

/** `AAAA-MM-DD` del día actual en Perú. */
export const hoy = () => diaEnLima.format(new Date());
/** `AAAA-MM-DD` en Perú de un instante cualquiera. */
export const diaDe = (iso: string) => diaEnLima.format(new Date(iso));

export function edad(nacimiento: string) {
  const [dia, actual] = [nacimiento.slice(0, 10), hoy()];
  const anios = Number(actual.slice(0, 4)) - Number(dia.slice(0, 4));
  return actual.slice(5) < dia.slice(5) ? anios - 1 : anios;
}

export function unAnioDespues(dia: string) {
  const anio = Number(dia.slice(0, 4)) + 1;
  return `${anio}${dia.slice(4) === "-02-29" ? "-02-28" : dia.slice(4)}`;
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Perú no cambia de hora: siempre es UTC-5. */
const medianocheLima = (dia: string) => new Date(`${dia}T00:00:00-05:00`);

/** Agrega a la consulta los instantes de un rango de días de Lima, ambos incluidos. */
export function ponerRango(consulta: URLSearchParams, desde?: string, hasta?: string) {
  if (desde && FECHA.test(desde)) {
    consulta.set("desde", medianocheLima(desde).toISOString());
  }
  if (hasta && FECHA.test(hasta)) {
    // Incluye el día completo: hasta el comienzo del siguiente.
    const fin = medianocheLima(hasta).getTime() + 24 * 60 * 60 * 1000;
    consulta.set("hasta", new Date(fin).toISOString());
  }
}
