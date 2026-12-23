# Citas, recordatorios y web pública

Cubre RF-46, RF-47, RF-48 y RNF-15.

## Agenda

- **Horarios**: hasta dos turnos por día y por optometrista, en Agenda → Horarios. El optometrista cambia el suyo; el administrador, el de todos. Sin horario, la agenda no muestra sus horas libres, pero igual se le pueden dar citas.
- **Días que no atiende**: vacaciones y feriados se bloquean a mano. Las citas que ya había no se cancelan solas; el sistema dice cuántas quedan.
- **Sin cruces**: un optometrista no tiene dos citas activas a la misma hora. `AgendaService` bloquea su agenda antes de escribir; ningún otro módulo debe escribir en `Cita`.
- **Ficha**: una cita puede no estar enlazada a un paciente. Se enlaza cuando la persona llega.

## Citas por WhatsApp

- La web no toma reservas. Sus botones abren el chat de la óptica con el mensaje ya escrito (`PEDIR_CITA`, en `lib/whatsapp.ts`), y quien atiende anota la cita en la Agenda.
- El número se escribe en Página web → WhatsApp. Sin número, los botones llevan a `/citas`, que muestra el teléfono o invita a ir a la tienda.
- `/reservar`, la dirección anterior, redirige a `/citas`.
- El estado `SOLICITADA` y el origen `WEB` quedan solo para las citas que se pidieron en línea antes de este cambio.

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

- Páginas: `/`, `/catalogo`, `/guias` y sus guías, `/citas`, `/pedido` y `/privacidad`. Las rutas públicas están en `PUBLICAS`, en `proxy.ts`.
- El teléfono, WhatsApp, horario, mapa y redes se escriben en Página web; lo que falta no se publica. La dirección sale de Sedes.
- El catálogo muestra las calidades activas y las monturas con stock. Los precios están ocultos hasta activarlos en Página web. Nunca muestra costos ni cantidades.
- Las lunas que se fabrican en la óptica salen de Inventario. Las que se hacen a pedido (resina blanca, bifocal, multifocal y alto índice) son texto fijo, en `(publica)/lunas-a-pedido.tsx`.
- Las marcas de monturas se escriben en Página web, una por línea.
- El probador (`simulador.tsx`) es una ilustración: superpone `lectura.webp`, nítida, sobre `lectura-desenfocada.webp`, según la zona que enfoca cada luna. Las dos deben tener el mismo encuadre.
- La consulta de un pedido muestra solo estado y fechas. Admite 10 por minuto y visitante.
- La API cree la dirección del visitante que le pasa el servidor web (`x-visitante`). Por eso no debe quedar expuesta a internet, y el proxy con HTTPS debe escribir `X-Forwarded-For`.
- Las imágenes de `(publica)/imagenes` son ilustraciones 3D propias, no fotos de la tienda ni de productos en venta. Se cambian reemplazando el archivo. En la portada, los lentes muestran `sala.webp` sobre `sala-desenfocada.webp`: las dos deben tener el mismo encuadre, y las filas del cartel están en `medir`, en `globals.css`.
- Las guías están en `(publica)/guias`. Son informativas: un optometrista debe revisarlas antes de publicar la web.
- `SITE_URL` es la dirección pública. En Docker se fija al construir la imagen.
