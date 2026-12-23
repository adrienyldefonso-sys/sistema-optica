/** Lo que el visitante encuentra ya escrito al abrir el chat. */
export const PEDIR_CITA = "Hola, quisiera reservar una cita para medirme la vista.";

export function enlaceWhatsapp(numero: string, mensaje: string) {
  const digitos = numero.replace(/\D/g, "");
  // Un celular peruano escrito sin código de país.
  const completo = digitos.length === 9 ? `51${digitos}` : digitos;
  return `https://wa.me/${completo}?text=${encodeURIComponent(mensaje)}`;
}
