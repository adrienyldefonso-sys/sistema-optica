const formato = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Lima",
});

export const fechaHora = (iso: string) => formato.format(new Date(iso));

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
