import { api, ApiError } from "@/lib/api";
import type { Pendientes } from "@/lib/avisos";

/** Lo consulta el menú cada poco para avisar de ventas sin recargar la página. */
export async function GET() {
  try {
    return Response.json(await api<Pendientes>("/inventario/avisos/pendientes"), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return new Response(error.message, { status: error.status });
  }
}
