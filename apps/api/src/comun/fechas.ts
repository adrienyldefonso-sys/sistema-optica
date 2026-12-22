/** Días de calendario como `AAAA-MM-DD`. Perú siempre es UTC-5. */
const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' });

export const hoyEnLima = () => dia.format(new Date());

/** Años cumplidos a la fecha `hoy`. */
export function edad(nacimiento: string, hoy = hoyEnLima()) {
  const anios = Number(hoy.slice(0, 4)) - Number(nacimiento.slice(0, 4));
  return hoy.slice(5) < nacimiento.slice(5) ? anios - 1 : anios;
}

/** Para las columnas `@db.Date`, que Prisma maneja como medianoche UTC. */
export const aFecha = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const deFecha = (fecha: Date) => fecha.toISOString().slice(0, 10);

/** El mismo día un año después; el 29 de febrero pasa al 28. */
export function unAnioDespues(iso: string) {
  const anio = Number(iso.slice(0, 4)) + 1;
  const resto = iso.slice(4) === '-02-29' ? '-02-28' : iso.slice(4);
  return `${anio}${resto}`;
}

/** Los instantes en que empieza cada día de Lima; `hasta` incluye el día completo. */
export const inicioEnLima = (iso: string) => new Date(`${iso}T00:00:00-05:00`);
export const rangoEnLima = (desde: string, hasta: string) => ({
  inicio: inicioEnLima(desde),
  fin: inicioEnLima(sumarDias(hasta, 1)),
});

export const sumarDias = (iso: string, dias: number) =>
  deFecha(new Date(aFecha(iso).getTime() + dias * 86_400_000));
