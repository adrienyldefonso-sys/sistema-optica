# AresVision

Sistema de gestión para la óptica AresVision (Perú): pacientes e historial clínico, recetas, inventario de lunas por medida y calidad, monturas, ventas y caja, órdenes de trabajo, facturación electrónica SUNAT y web pública.

## Visión

Ser la plataforma con la que AresVision atiende, vende y controla todo desde un solo lugar: cada paciente con su historia visual completa, cada luna contada por medida y calidad, y cada trabajo rastreado desde la receta hasta la entrega.

### Objetivos

- Stock de lunas exacto: diferencia menor al 2 % entre sistema e inventario físico en cada conteo mensual.
- Historial clínico 100 % digital, con cada receta consultable en menos de 10 segundos.
- Estado de cada orden de trabajo visible en todo momento, con aviso al paciente cuando está lista.
- Caja cuadrada al cierre diario, con adelantos y saldos pendientes a la vista.
- Reporte mensual de unidades, costo y margen por calidad de luna.
- Recordatorio automático de control visual a los 12 meses de la última receta.

## Roadmap

| Fase | Contenido | Pasa a la siguiente cuando |
|---|---|---|
| 0. Fundaciones | Usuarios, roles, auditoría, base de datos, CI y Docker | Se puede iniciar sesión y desplegar |
| 1. MVP | Pacientes y recetas, inventario de lunas, monturas, ventas y caja, órdenes de trabajo | La óptica opera un día completo solo con el sistema |
| 2. Gestión | Facturación electrónica SUNAT, compras y proveedores, reportes y tablero | Comprobantes emitidos y caja cuadrada un mes |
| 3. Clientes | Citas, recordatorios por WhatsApp o correo, web pública | Pacientes piden cita por WhatsApp y consultan su pedido en línea |
| 4. Crecimiento | Varias sedes con stock independiente, mejoras según uso | — |

La división en hilos de trabajo está en [docs/hilos-de-trabajo.md](docs/hilos-de-trabajo.md) y los 48 requerimientos funcionales y 15 no funcionales en [docs/requerimientos.md](docs/requerimientos.md).

## Estructura

```
apps/
  web/   Next.js 16 + Tailwind: web pública y sistema interno
  api/   NestJS 12 + Prisma 7: API REST
    prisma/schema.prisma   Modelo de datos inicial
docs/    Requerimientos y plan de trabajo
```

Regla del inventario: cada combinación calidad × tipo de visión × esfera × cilindro es una fila de `LunaVariante`, y su stock solo cambia mediante movimientos del kardex (`MovimientoInventario`) dentro de una transacción.

## Cómo levantarlo

Requisitos: Node.js 22+, pnpm 10 y Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env          # completa JWT_SECRET, ADMIN_EMAIL y ADMIN_PASSWORD
cp apps/web/.env.example apps/web/.env.local
pnpm db:up          # PostgreSQL en localhost:5432
pnpm db:migrate     # crea las tablas
pnpm db:seed        # crea la sede principal y el primer administrador
pnpm db:demo        # opcional: datos ficticios para probar
pnpm dev            # web en http://localhost:3000, API en http://localhost:4000/api/docs
```

Otros comandos: `pnpm build`, `pnpm lint`, `pnpm test` y `pnpm test:e2e`. Esta última usa la base `aresvision_test`, que borra y crea sola.

`pnpm db:demo` carga pacientes, recetas, stock, precios, ventas y citas ficticias, y crea `vendedor@aresvision.pe` y `optometrista@aresvision.pe` con la contraseña de `ADMIN_PASSWORD`. Solo funciona en una base sin pacientes. No lo uses en la base de la óptica.

### Todo en Docker

```bash
cp .env.example .env    # completa los valores
docker compose -f docker-compose.yml -f docker-compose.app.yml up --build -d
```

Aplica las migraciones, crea el administrador y deja la web en `http://localhost:3000`. Para usarla desde otros equipos va detrás de un proxy con HTTPS: sin HTTPS los navegadores rechazan las cookies de sesión.

Para cargar los datos ficticios en este modo:

```bash
docker compose -f docker-compose.yml -f docker-compose.app.yml run --rm migrar node dist/demo.js
```

## Usuarios, permisos y auditoría

Cómo funcionan y cómo usarlos en un módulo nuevo: [docs/fundaciones.md](docs/fundaciones.md).

## Pacientes, historial y recetas

Reglas del módulo y qué reutilizar desde ventas y órdenes de trabajo: [docs/pacientes-y-recetas.md](docs/pacientes-y-recetas.md).

## Inventario de lunas

Reglas del stock, el kardex y los conteos, y cómo descontar desde otro módulo: [docs/inventario.md](docs/inventario.md).

## Monturas, ventas, caja y órdenes

El recorrido de la receta a la entrega y sus reglas: [docs/ventas-y-ordenes.md](docs/ventas-y-ordenes.md).

## Compras, reportes y facturación

Reglas de cada módulo y qué falta para emitir comprobantes reales: [docs/compras-reportes-facturacion.md](docs/compras-reportes-facturacion.md).

## Citas, recordatorios y web pública

Reglas de la agenda, modo de prueba de los avisos y qué publica la web: [docs/citas-y-web.md](docs/citas-y-web.md).
