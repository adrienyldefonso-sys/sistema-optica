# Fundaciones: usuarios, permisos y auditoría

Lo que todo módulo nuevo debe usar.

## Permisos por rol

La matriz está en `apps/api/src/permisos/matriz.ts`. «Gestionar» incluye «ver»; lo vacío está prohibido.

| Módulo | Administrador | Optometrista | Vendedor |
|---|---|---|---|
| Usuarios, sedes, auditoría | gestionar | | |
| Pacientes (datos de contacto) | gestionar | gestionar | gestionar |
| Clínica (consultas, historial, recetas) | ver | gestionar | ver |
| Inventario | gestionar | ver | ver |
| Lunas (ingresos, conteos, mínimos y avisos de venta) | gestionar | gestionar | |
| Ventas | gestionar | | gestionar |
| Caja | gestionar | | gestionar |
| Órdenes de trabajo | gestionar | ver | gestionar |
| Compras, reportes | gestionar | | |
| Agenda de citas | gestionar | gestionar | gestionar |
| Recordatorios | gestionar | ver | gestionar |
| Página web | gestionar | | |

La facturación usa los permisos de ventas; los datos fiscales de la óptica, el de sedes.

No hay rol de taller: el vendedor también lleva las órdenes de trabajo. Consulta el inventario para confirmar la fecha de entrega al cliente.

`Paciente.antecedentes` es un dato clínico aunque esté en la ficha: modificarlo pide `clinica` en `gestionar`, no solo `pacientes`.

## En la API

- **Rutas**: cada una lleva `@Permiso('ventas', 'gestionar')`. Sin permiso declarado responde 403; las públicas llevan `@Public()`. El usuario se obtiene con `@CurrentUser() usuario: UsuarioSesion`.
- **Escrituras**: siempre dentro de `prisma.transaccion((tx) => …)`, que registra quién hizo el cambio. Una escritura fuera de ella falla en la base de datos. Las tareas sin usuario usan `prisma.transaccionSistema()`.
- **Tablas nuevas**: su migración agrega el trigger de auditoría (instrucciones en `prisma/migrations/20261222030000_auditoria_triggers`). Una prueba e2e falla si falta.
- **Validación**: esquemas de Zod en `@Body({ schema })`, `@Query({ schema })` y `@Param('id', { schema: idSchema })`.

## En la web

- El navegador nunca llama a la API: lo hacen las páginas y acciones del servidor con `api()` de `src/lib/api.ts`. Los tokens viven en cookies que JavaScript no puede leer.
- Cada página empieza con `await exigirPermiso('ventas')`.
- Al construir un módulo, agrégalo a su área en `src/lib/modulos.ts` para que aparezca en el menú.
- Los atajos de teclado (F2, F3…) están en `src/lib/atajos.ts`. Una tecla hace lo mismo para todos los roles.
- `proxy.ts` pide sesión en todas las rutas salvo las de `PUBLICAS`.

## Atajos de teclado

| Tecla | Qué hace | Quién la tiene |
|---|---|---|
| F1 | Lista de atajos | todos |
| F2 | Nueva venta | vendedor, administrador |
| F3 | Buscar paciente | todos |
| F4 | ¿Hay lunas? | todos |
| F6 | Nuevo paciente | todos |
| F7 | Agenda de hoy | todos |
| F8 | Caja | vendedor, administrador |
| F9 | Órdenes de trabajo | todos |
| F10 | Ingreso de lunas | optometrista, administrador |
| Ctrl + S | Guarda el formulario donde está el cursor | todos |

Si hay algo escrito sin guardar, preguntan antes de salir. F5, F11 y F12 quedan para el navegador. Un editor que no es un `<form>` marca su contenedor con `data-sin-guardar` y su botón con `data-guardar`.

## Sesión

- Contraseñas con argon2id, mínimo 10 caracteres. La que pone un administrador es temporal: la persona debe cambiarla antes de operar.
- A los 5 intentos fallidos la cuenta se bloquea 15 minutos; un administrador puede desbloquearla antes.
- El token de acceso dura 15 minutos. La sesión vence tras 12 horas sin uso o a los 7 días.
- Desactivar a un usuario o cambiar su rol surte efecto en su siguiente petición.
- La renovación de tokens se coordina en la memoria del servidor web: corre una sola instancia de `web`, o mueve esa coordinación a un almacén compartido antes de escalar.

## Auditoría

La tabla `Auditoria` guarda fecha, usuario, acción y los valores antes y después. La escriben triggers de PostgreSQL, así que cubre también los cambios hechos por SQL, y no admite modificar ni borrar filas. Contiene datos clínicos de las recetas, por eso solo la ve el administrador.
