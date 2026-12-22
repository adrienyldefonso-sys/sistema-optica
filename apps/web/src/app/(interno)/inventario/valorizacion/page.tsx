import { Aviso, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { soles, TIPOS_VISION, type TipoVision } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";

type Fila = {
  calidadId: string;
  calidad: string;
  tipoVision: TipoVision;
  unidades: number;
  sinCosto: number;
  valor: string;
};

export default async function Valorizacion() {
  await exigirPermiso("inventario", "gestionar");
  const filas = await api<Fila[]>("/inventario/valorizacion");
  const sumar = (campo: "unidades" | "sinCosto" | "valor") =>
    filas.reduce((suma, fila) => suma + Number(fila[campo]), 0);
  const sinCosto = sumar("sinCosto");
  return (
    <>
      <Titulo>Valor del inventario</Titulo>
      {filas.length === 0 ? (
        <p className="text-tenue">No hay lunas en stock.</p>
      ) : (
        <>
          <Tabla columnas={["Calidad", "Tipo", "Unidades", "Valor a costo promedio"]}>
            {filas.map((fila) => (
              <tr key={`${fila.calidadId}-${fila.tipoVision}`} className="tabular-nums">
                <td>{fila.calidad}</td>
                <td>{TIPOS_VISION[fila.tipoVision]}</td>
                <td>{fila.unidades}</td>
                <td>{soles(fila.valor)}</td>
              </tr>
            ))}
            <tr className="font-semibold tabular-nums">
              <td colSpan={2}>Total</td>
              <td>{sumar("unidades")}</td>
              <td>{soles(sumar("valor"))}</td>
            </tr>
          </Tabla>
          {sinCosto > 0 && (
            <div className="mt-4">
              <Aviso tipo="error">
                {sinCosto} unidades no tienen costo registrado, así que el valor real es mayor.
              </Aviso>
            </div>
          )}
        </>
      )}
    </>
  );
}
