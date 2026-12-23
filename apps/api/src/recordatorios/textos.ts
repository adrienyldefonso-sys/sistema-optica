const fechaHora = new Intl.DateTimeFormat('es-PE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'America/Lima',
});

const primerNombre = (nombre: string) => nombre.trim().split(/\s+/)[0];

// La hora ya termina en punto: «10:00 a. m.».
export const textoCita = (
  nombre: string,
  inicio: Date,
  direccion: string | null,
) =>
  `Hola, ${primerNombre(nombre)}. Te recordamos tu cita en Óptica Ares Vision: ${fechaHora.format(inicio)}${
    direccion ? ` Te esperamos en ${direccion}.` : ''
  }`;

export const textoTrabajoListo = (
  nombre: string,
  codigo: string,
  web: string,
) =>
  `Hola, ${primerNombre(nombre)}. Tus lentes ya están listos en Óptica Ares Vision. Tu código de pedido es ${codigo}: ${web}/pedido?codigo=${encodeURIComponent(codigo)}`;

/** `paciente` se nombra aparte cuando el mensaje va a su apoderado. */
export const textoControl = (
  nombre: string,
  paciente: string | null,
  web: string,
) =>
  `Hola, ${primerNombre(nombre)}. Ya pasó un año desde ${
    paciente
      ? `la última medida de la vista de ${paciente}`
      : 'tu última medida de la vista'
  } en Óptica Ares Vision. Te recomendamos un control: separa tu cita en ${web}/citas`;
