import { textoMedida, type Medida, type TipoVision } from "./lunas";

export type Aviso = {
  id: string;
  fecha: string;
  garantia: boolean;
  anulada: boolean;
  venta: { id: string; numero: string };
  vendedor: string;
  paciente: { nombres: string; apellidos: string } | null;
  calidad: string;
  tipoVision: TipoVision;
  lunas: (Medida & { ojo: "OD" | "OI" })[];
};

export type AvisoDetalle = Omit<Aviso, "lunas"> & {
  nuevo: boolean;
  lunas: (Aviso["lunas"][number] & {
    origen: "STOCK" | "LABORATORIO";
    lunaVarianteId: string | null;
    quedan: number;
  })[];
};

export type Pendientes = { nuevos: number; ultimo: Aviso | null };

/** «Par de Blue protect: OD Esf -1.00 Cil 0.00 · OI …» */
export function textoAviso({ calidad, lunas }: Aviso) {
  const medidas = lunas.map((l) => `${l.ojo} ${textoMedida(l)}`).join(" · ");
  return `${lunas.length === 2 ? "Par" : "1 luna"} de ${calidad}: ${medidas}`;
}
