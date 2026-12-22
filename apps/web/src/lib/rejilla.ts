import "server-only";

export const contar = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Lo escrito en una RejillaCantidades, por casilla. */
export function leerRejilla(datos: FormData) {
  return [...datos.entries()].flatMap(([nombre, valor]) => {
    const medida = /^m:(-?[\d.]+)\/(-?[\d.]+)$/.exec(nombre);
    if (!medida) return [];
    return {
      nombre,
      texto: String(valor).trim(),
      esfera: Number(medida[1]),
      cilindro: Number(medida[2]),
    };
  });
}

export const valoresDe = (casillas: ReturnType<typeof leerRejilla>) =>
  Object.fromEntries(casillas.map((c) => [c.nombre, c.texto]));
