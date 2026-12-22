# Monturas, ventas, caja y órdenes de trabajo

Cubre RF-16, RF-27 a RF-34 y RF-36 a RF-41. La API está en `apps/api/src/articulos`, `ventas`, `caja` y `ordenes`; las pantallas, en `/inventario/articulos`, `/ventas`, `/caja` y `/ordenes`.

## Recorrido

1. Desde la receta, **Cotizar o vender** muestra cada calidad con su precio y si sus lunas están en stock.
2. La cotización no toca el stock y vale 15 días. Se imprime, se envía o se confirma.
3. Al confirmar se descuentan lunas y artículos, se cobra el adelanto y se crea la orden, todo en una transacción.
4. La orden pasa por registrada, en laboratorio, en montaje, control de calidad, lista y entregada. El laboratorio se puede saltar.

## Reglas

**Artículos.** Monturas, accesorios y lentes de contacto son `Articulo`, con stock por sede y kardex, igual que las lunas. Sin código de barras propio reciben uno `AV000123`. Los que van por lote venden primero el que vence antes, y nunca uno vencido.

**Precios.** El de las lunas es por unidad, con IGV, por calidad, tipo y tramo de graduación; se usa el tramo más barato que cubre la medida. Fuera de lista, el vendedor escribe el precio. Los precios de la cotización se mantienen mientras no se edite.

**Descuentos.** El vendedor llega hasta 10 % y el administrador hasta 100 %; se cambia en `/ventas/precios`. Para uno mayor, el administrador lo pone en la cotización y el vendedor puede seguir trabajando con ese porcentaje.

**Lunas.** Se venden solo desde una receta. Las monofocales salen del stock si alcanza; las demás, y las que llevan prisma, siempre van al laboratorio. Lejos y cerca en dos lentes son dos ventas.

**Caja.** Una abierta por sede. Todo cobro y reembolso la necesita. Una diferencia en el arqueo se explica antes de cerrar.

**Entrega.** Con saldo pendiente solo entrega el administrador.

**Anular, devolver y garantía**

| | Cuándo | Dinero | Stock |
|---|---|---|---|
| Anular | Nada entregado | Se devuelve todo | Vuelven los artículos y las lunas sin cortar |
| Devolución | Venta confirmada; las lunas, ya entregadas | Se devuelve lo pagado de más, con el descuento prorrateado | Vuelven los artículos en buen estado; las lunas, nunca |
| Garantía | Venta confirmada | Sin costo | Sale el reemplazo; si son lunas, con una orden nueva |

## Quién hace qué

| | Administrador | Optometrista | Vendedor |
|---|---|---|---|
| Vender, cobrar, caja, anular, devoluciones | sí | | sí |
| Mover órdenes | sí | solo ve | sí |
| Precios, límites, artículos y su stock | sí | | solo ve |
| Costos | sí | | |

## Para otros módulos

- `VentaLinea.costoUnitario` guarda el costo del momento de la venta: el margen sale de ahí. En lunas de laboratorio queda en `null` hasta que el administrador lo registra en la orden.
- `OrdenTrabajo.codigo` es aleatorio, así que sirve para consultar el pedido sin iniciar sesión.
- El stock de un artículo cambia solo con `KardexService.registrarArticulos`, dentro de la transacción.
