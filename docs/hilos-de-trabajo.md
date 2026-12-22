# División del proyecto en hilos de trabajo

Cada hilo es un frente de trabajo con su propia rama y pull requests sobre este repositorio. El orden indica dependencias: un hilo empieza cuando los que necesita ya dejaron listas sus bases.

| # | Hilo | Fase | Requerimientos | Depende de |
|---|---|---|---|---|
| 1 | Fundaciones: usuarios, roles y auditoría | 0 | Transversal, RNF-01, 02, 05, 13, 14 | — |
| 2 | Pacientes, historial clínico y recetas | 1 | RF-01 a RF-16 | 1 |
| 3 | Inventario de lunas (matriz y kardex) | 1 | RF-17 a RF-26, RNF-06 | 1 |
| 4 | Monturas y accesorios | 1 | RF-27 a RF-29 | 3 (reutiliza el kardex) |
| 5 | Ventas y caja | 1 | RF-30 a RF-34, RF-36, RF-37 | 2, 3, 4 |
| 6 | Órdenes de trabajo | 1 | RF-38 a RF-41 | 2, 5 |
| 7 | Facturación electrónica SUNAT | 2 | RF-35 | 5 |
| 8 | Compras, proveedores, reportes y tablero | 2 | RF-42 a RF-45 | 3, 5 |
| 9 | Citas, recordatorios y web pública | 3 | RF-46 a RF-48, RNF-15 | 2, 6 |

Los hilos 2 y 3 pueden avanzar en paralelo en cuanto el hilo 1 termine.

## Alcance de cada hilo

### 1. Fundaciones: usuarios, roles y auditoría
Login con contraseña cifrada (argon2), JWT con refresh token, bloqueo tras 5 intentos, roles (administrador, optometrista, vendedor) y permisos por módulo, sedes, registro de auditoría de cambios, primera migración de Prisma, Docker y GitHub Actions (lint, pruebas y build en cada PR). Pantalla de inicio de sesión y layout del sistema interno.

### 2. Pacientes, historial clínico y recetas
Ficha del paciente con DNI y antecedentes, búsqueda rápida, consultas, línea de tiempo, menores con apoderado y consentimiento (Ley 29733). Receta OD/OI con validación de pasos de 0.25 y eje 0 a 180, DIP, adición, tipo de visión, recetas externas, comparación entre recetas e impresión en PDF con el formato de AresVision. Solo el optometrista registra datos clínicos; el vendedor y el administrador los consultan.

### 3. Inventario de lunas
Catálogo de calidades (resina antireflex, blue protect, fotomatic blue), variantes por calidad × tipo × esfera × cilindro, grilla de stock con colores, ingresos por compra, salidas por merma o garantía, kardex con saldo, stock mínimo con alertas, inventario físico con ajuste autorizado y costo promedio. Todo movimiento en transacción, sin stock negativo. Pruebas automatizadas obligatorias.

### 4. Monturas y accesorios
Monturas por marca, modelo, color, material y talla con código de barras; accesorios y lentes de contacto con lote y vencimiento; impresión de etiquetas. Usa el mismo kardex que las lunas.

### 5. Ventas y caja
Cotización de montura + lunas + servicio con lista de precios por calidad, venta con adelanto y saldo, pagos combinados (efectivo, tarjeta, transferencia, Yape, Plin), descuentos con límite por rol, apertura y cierre de caja con arqueo, devoluciones y garantías, cuentas por cobrar. Confirmar la venta descuenta stock o sugiere pedido al laboratorio.

### 6. Órdenes de trabajo
Orden generada desde la receta y la venta, con montura, lunas, laboratorio y fecha prometida; estados registrada → en laboratorio → en montaje → control de calidad → lista → entregada; impresión para el taller y alertas de atraso. Cada orden tiene un código para consulta pública.

### 7. Facturación electrónica SUNAT
Elegir un proveedor OSE/PSE, emitir boletas y facturas desde la venta, notas de crédito por devolución, guardar serie y número, y manejar reintentos cuando el proveedor no responda.

### 8. Compras, proveedores, reportes y tablero
Proveedores y laboratorios con RUC, órdenes de compra con recepción parcial que generan ingresos al kardex, reportes de ventas por día, vendedor, calidad y método de pago, margen por calidad, medidas sin rotación y tablero del día.

### 9. Citas, recordatorios y web pública
Agenda por optometrista, recordatorios por WhatsApp o correo (trabajo listo y control anual a los 12 meses), y la web pública de AresVision con catálogo, ubicación, reserva de citas y consulta del estado del pedido por código, optimizada para SEO y móvil.
