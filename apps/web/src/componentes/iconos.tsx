import {
  BarChart3,
  Bell,
  Boxes,
  CalendarDays,
  ClipboardList,
  FileText,
  Glasses,
  Globe,
  House,
  type LucideIcon,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import type { NombreIcono } from "@/lib/modulos";

const ICONOS: Record<NombreIcono, LucideIcon> = {
  agenda: CalendarDays,
  auditoria: ShieldCheck,
  caja: Wallet,
  compras: Truck,
  facturacion: Receipt,
  inicio: House,
  inventario: Boxes,
  lunas: Glasses,
  ordenes: ClipboardList,
  pacientes: Users,
  recetas: FileText,
  recordatorios: Bell,
  reportes: BarChart3,
  sedes: Store,
  usuarios: UserCog,
  ventas: ShoppingCart,
  web: Globe,
};

/** Decorativo: siempre va junto a su texto. */
export function Icono({
  nombre,
  className = "size-5 shrink-0",
}: {
  nombre: NombreIcono;
  className?: string;
}) {
  const Dibujo = ICONOS[nombre];
  return <Dibujo aria-hidden className={className} />;
}
