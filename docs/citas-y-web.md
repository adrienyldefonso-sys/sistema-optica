# Citas, recordatorios y web pública

Cubre RF-46, RF-47, RF-48 y RNF-15.

## Agenda

- **Horarios**: hasta dos turnos por día y por optometrista, en Agenda → Horarios. El optometrista cambia el suyo; el administrador, el de todos. Sin horario, la web no ofrece sus horas, pero la óptica sí puede darle citas.
- **Días que no atiende**: vacaciones y feriados se bloquean a mano. Las citas que ya había no se cancelan solas; el sistema dice cuántas quedan.
- **Sin cruces**: un optometrista no tiene dos citas activas a la misma hora. `AgendaService` bloquea su agenda antes de escribir; ningún otro módulo debe escribir en `Cita`.
- **Ficha**: una cita puede no estar enlazada a un paciente. La web nunca dice si alguien ya es paciente.

## Reservas desde la web

- Se ofrecen los próximos 30 días, con 2 horas de anticipación. El visitante no elige optometrista: la toma el que tenga menos citas ese día.
- La hora queda apartada y la cita «Por confirmar» hasta que la óptica la confirme o rechace.
- Límites: 2 citas pendientes por teléfono, 5 reservas y 10 consultas de pedido por minuto y visitante.
- La API cree la dirección del visitante que le pasa el servidor web (`x-visitante`). Por eso no debe quedar expuesta a internet, y el proxy con HTTPS debe escribir `X-Forwarded-For`.

## Recordatorios

Una tarea los revisa cada 15 minutos, de 9 a. m. a 8 p. m.:

| Aviso | Cuándo | A quién |
|---|---|---|
| Cita | menos de 24 horas antes, si está confirmada | el teléfono de la cita |
| Trabajo listo | la orden está en `LISTA` | el paciente |
| Control anual | un año después de la última receta, hasta 60 días más | el paciente que dio su consentimiento y no tiene otra cita |

Si el paciente es menor, se escribe a su apoderado. Cada aviso se genera una sola vez (`Recordatorio.clave`).

**Modo de prueba.** `RECORDATORIOS_MODO=prueba` es el único modo: los mensajes se guardan como «Simulado» y no se envía ninguno. Para enviarlos hay que agregar una clase `Mensajeria` con el proveedor elegido.

## Web pública

- Páginas: `/`, `/catalogo`, `/reservar`, `/pedido` y `/privacidad`. Las rutas públicas están en `PUBLICAS`, en `proxy.ts`.
- El teléfono, WhatsApp, horario, mapa y redes se escriben en Página web; lo que falta no se publica. La dirección sale de Sedes.
- El catálogo muestra las calidades activas y las monturas con stock. Los precios están ocultos hasta activarlos en Página web. Nunca muestra costos ni cantidades.
- La consulta de un pedido muestra solo estado y fechas.
- `SITE_URL` es la dirección pública. En Docker se fija al construir la imagen.
