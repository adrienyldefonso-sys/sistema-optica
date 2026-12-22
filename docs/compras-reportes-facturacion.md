# Compras, reportes y facturación

Cubre RF-35 y RF-42 a RF-45. La API está en `apps/api/src/{compras,proveedores,reportes,facturacion}` y las pantallas en las carpetas del mismo nombre de `apps/web/src/app/(interno)`.

## Compras

Solo el administrador compra. Una orden pasa por borrador → pedida → recibida; también puede anularse, o cerrarse incompleta si lo que falta ya no llegará.

- **Contenido**: lunas por medida (en la misma grilla del inventario) y artículos, cada uno con su costo. Solo un borrador se modifica.
- **Sugerencias**: llenan la grilla con las lunas bajo mínimo, hasta quedar con el doble del mínimo. Descuentan lo que ya está en camino en otras órdenes.
- **Entregas**: se registran por partes. Cada una entra al kardex por `KardexService` con el costo real y el número de factura o guía, en la misma transacción.
- **De más**: no se recibe más de lo pedido. Si el proveedor manda unidades extra, van por Inventario → Ingreso.
- **Costos**: siempre con IGV, igual que los precios de venta, para que el margen compare lo mismo.

## Reportes y tablero

- **Ventas** por día, vendedor, producto y método de pago. No cuentan cotizaciones ni ventas anuladas. El descuento de la venta se reparte entre sus líneas y una devolución se resta del día de la venta.
- **Cobrado** es otra cifra: el dinero que entró en esas fechas, aunque la venta sea anterior.
- **Margen por calidad**: usa el costo que la luna tenía el día de la venta. Las mermas y garantías se muestran aparte.
- **Sin rotación**: lo que tiene stock y no se vende en el plazo elegido, valorizado al costo promedio.
- **Tablero** (`/inicio`): cada rol ve solo lo que sus permisos permiten. El vendedor ve sus ventas del día, no las de todos.

Los días van de medianoche a medianoche de Lima: usa `rangoEnLima` de `src/comun/fechas.ts`.

## Facturación electrónica

**Está en modo de prueba: nada se envía a SUNAT y ningún comprobante tiene valor tributario.** El PDF y las pantallas lo dicen.

- Emite quien gestiona ventas. Los datos fiscales de la óptica solo los cambia el administrador, y sin ellos no se emite.
- Cada venta lleva un solo comprobante vigente, por el total. Se emite desde `/facturacion/nuevo?ventaId=…`.
- Una boleta de más de S/ 700 exige el documento del cliente; una factura, su RUC y dirección.
- Un comprobante emitido no se modifica ni se borra (lo impide un trigger). Se corrige con una nota de crédito: por lo devuelto en la venta, o por todo si los datos estaban mal, y entonces se puede emitir otro.
- **Por emitir** lista las ventas sin comprobante y las devoluciones sin su nota.
- Cada sede tiene sus series, con números separados para prueba y producción. La numeración real empieza en 1.
- Si el proveedor no responde, el comprobante queda pendiente y se reintenta solo con el mismo número: a los 2, 4, 8… minutos, hasta cada 6 horas.

### Pasar a producción

1. Contratar un PSE u OSE y obtener sus credenciales.
2. Escribir una clase que extienda `EmisorSunat` (`facturacion/emisor-sunat.ts`) con `modo = 'PRODUCCION'`. Un «ya fue registrado» se trata como aceptado, porque los envíos pueden repetirse.
3. Ponerla en `FacturacionModule` en lugar de `EmisorDePrueba` y leer las credenciales de variables de entorno.
4. Revisar con el contador antes de emitir el primero:
   - El régimen tributario. Todo se calcula con IGV de 18 %, y en el Nuevo RUS no se emiten facturas.
   - Los adelantos. Hoy el comprobante sale por la venta completa, no por cada pago.
   - Los plazos de envío, que cambian en 2027 ([SUNAT](https://cpe.sunat.gob.pe/cambios-para-2027)).
   - Los códigos de motivo y de documento contra los catálogos 06 y 09 vigentes.
