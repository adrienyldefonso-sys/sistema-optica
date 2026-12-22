import { redirect } from "next/navigation";

// Aquí irá la web pública de AresVision; por ahora la raíz lleva al sistema.
export default function Raiz() {
  redirect("/inicio");
}
