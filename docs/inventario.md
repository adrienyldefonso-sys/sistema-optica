# Inventario de lunas

Cubre RF-17 a RF-26 y RNF-06. La API está en `apps/api/src/inventario` y las pantallas en `apps/web/src/app/(interno)/inventario`.

## Reglas

- **Producto**: cada calidad × tipo × esfera × cilindro de una sede es una `LunaVariante`. Un índice distinto es otra calidad.
- **Unidades**: el stock se cuenta por luna, no por par. Una receta con la misma medida en ambos ojos necesita dos.
- **Cilindro negativo**: una medida con cilindro positivo se transpone al entrar (+1.00 cil +0.50 pasa a +1.50 cil -0.50), porque es la misma luna.
- **Kardex**: el stock solo cambia con un `MovimientoInventario`, y no se pueden modificar ni borrar. Un ingreso mal registrado se corrige con una salida o un conteo.
- **Costo promedio**: cada ingreso lo recalcula; las salidas y los ajustes van al promedio vigente.
- **Rango de stock**: cada calidad define las medidas de su grilla. Lo que no hay en stock se sugiere pedir al laboratorio.
- **Sede**: cada usuario ve y registra el stock de su sede.

La base de datos rechaza un stock negativo y cualquier transacción que deje un stock distinto del último saldo de su kardex.

## Quién hace qué

| | Administrador | Optometrista | Vendedor |
|---|---|---|---|
| Ver stock, disponibilidad, alertas y kardex | sí | sí | sí |
| Agregar lunas propias, contar, fijar mínimos | sí | sí | |
| Recibir avisos de lunas vendidas | sí | sí | |
| Registrar compras, lunas rotas y otras salidas | sí | | |
| Calidades, costos y valorización | sí | | |

El optometrista tiene el permiso `lunas`; lo que solo hace el administrador pide `inventario` en `gestionar`.

## Ingresos

Una luna entra por **fabricación propia**, como **inventario inicial** o por **compra** a un proveedor. La compra lleva documento y costo; en las otras el costo es opcional y, si falta, la luna entra al costo promedio vigente.

## Avisos de lunas vendidas

Cada venta con lunas, y cada reposición por garantía, aparece en Inventario → Lunas vendidas con las medidas, si fue un par o una sola, y cuántas quedan. El menú muestra cuántas faltan ver y avisa en pantalla en menos de 30 segundos. Cada persona marca las suyas.

Los avisos se leen de las órdenes de trabajo, sin tabla aparte; `Usuario.avisosVistosHasta` guarda hasta cuándo vio cada quien. La consulta periódica se detiene a los 10 minutos sin usar el equipo, para que la sesión venza como siempre.

## Inventario físico

Se abre un conteo por calidad y tipo, se escriben las unidades encontradas y se autoriza. Cada línea guarda el stock que había al contarla, y el ajuste aplica solo esa diferencia: lo que se vendió entre el conteo y la autorización no se descuenta dos veces. Las medidas sin contar no cambian.

## Descontar desde otro módulo

Importa `InventarioModule` y llama a `KardexService` dentro de la transacción de la venta, para que ambas se confirmen o se deshagan juntas:

```ts
this.prisma.transaccion(async (tx) => {
  const venta = await tx.venta.create({ … });
  await this.kardex.registrar(tx, [
    { lunaVarianteId, tipo: 'VENTA', cantidad: -1, documento: venta.id },
  ]);
});
```

Si no alcanza el stock responde 409 y no se guarda nada. Una devolución usa `tipo: 'DEVOLUCION'` con cantidad positiva.

Los artículos usan `registrarArticulos`, con `articuloId` y, si van por lote, `loteId`. Precios de venta: [ventas-y-ordenes.md](ventas-y-ordenes.md).
