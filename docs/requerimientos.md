# Requerimientos de AresVision

Fuente: investigación de requerimientos del sistema (diciembre 2026). Prioridad: **Alta** = MVP (fase 1), **Media** = fase 2, **Baja** = fase 3.

## Requerimientos funcionales

### Pacientes e historial clínico

| Código | Requerimiento | Prioridad |
|---|---|---|
| RF-01 | Registrar paciente: nombres, DNI, fecha de nacimiento, teléfono, correo, dirección, ocupación | Alta |
| RF-02 | Buscar paciente por DNI, nombre o teléfono en menos de 2 segundos | Alta |
| RF-03 | Registrar antecedentes: diabetes, hipertensión, cirugías oculares, alergias, uso previo de lentes | Alta |
| RF-04 | Registrar cada consulta con motivo, agudeza visual, examen y diagnóstico | Alta |
| RF-05 | Ver la línea de tiempo del paciente: consultas, recetas, compras y trabajos | Alta |
| RF-06 | Comparar la graduación entre recetas para ver la evolución | Media |
| RF-07 | Adjuntar archivos al historial (fotos, exámenes, consentimientos) | Media |
| RF-08 | Registrar menores con apoderado | Media |

### Recetas

| Código | Requerimiento | Prioridad |
|---|---|---|
| RF-09 | Registrar receta por ojo (OD/OI): esfera, cilindro, eje, adición, prisma, agudeza visual | Alta |
| RF-10 | Registrar distancia interpupilar (lejos/cerca) y altura de montaje | Alta |
| RF-11 | Validar rangos: esfera y cilindro en pasos de 0.25, eje de 0 a 180 | Alta |
| RF-12 | Indicar tipo de visión recomendada: monofocal, bifocal, progresivo, ocupacional | Alta |
| RF-13 | Registrar optometrista responsable y fecha de vencimiento sugerida | Alta |
| RF-14 | Imprimir o enviar en PDF la receta con el formato de la óptica | Alta |
| RF-15 | Registrar recetas externas (traídas de otro especialista) | Media |
| RF-16 | Generar la orden de trabajo y la cotización directamente desde la receta | Alta |

### Inventario de lunas

| Código | Requerimiento | Prioridad |
|---|---|---|
| RF-17 | Configurar catálogo de calidades: resina antireflex, blue protect, fotomatic blue y otras futuras | Alta |
| RF-18 | Llevar stock por combinación calidad × tipo × esfera × cilindro (matriz) | Alta |
| RF-19 | Ver el stock como grilla esfera/cilindro por calidad, con colores para stock bajo o en cero | Alta |
| RF-20 | Registrar ingresos de lunas por compra con proveedor, costo unitario y documento | Alta |
| RF-21 | Descontar stock al confirmar una venta u orden; si no hay stock, sugerir pedido a laboratorio | Alta |
| RF-22 | Registrar salidas por merma, rotura en montaje o garantía, con motivo | Alta |
| RF-23 | Kardex por luna: todos los movimientos con fecha, usuario y saldo | Alta |
| RF-24 | Definir stock mínimo por medida y alertar cuando se alcance | Media |
| RF-25 | Inventario físico: conteo, comparación con sistema y ajuste con autorización | Media |
| RF-26 | Valorizar el inventario a costo promedio | Media |

### Monturas y accesorios

| Código | Requerimiento | Prioridad |
|---|---|---|
| RF-27 | Registrar monturas por marca, modelo, color, material, talla y código de barras | Alta |
| RF-28 | Registrar accesorios y lentes de contacto con lote y fecha de vencimiento | Media |
| RF-29 | Imprimir etiquetas con código de barras | Media |

### Ventas y caja

| Código | Requerimiento | Prioridad |
|---|---|---|
| RF-30 | Cotizar montura + lunas + servicio con lista de precios por calidad | Alta |
| RF-31 | Registrar venta con adelanto y saldo pendiente | Alta |
| RF-32 | Aceptar pagos en efectivo, tarjeta, transferencia y billeteras digitales, incluso combinados | Alta |
| RF-33 | Aplicar descuentos con límite por rol | Alta |
| RF-34 | Apertura y cierre de caja diario con arqueo | Alta |
| RF-35 | Emitir comprobantes (boleta/factura electrónica) mediante un proveedor autorizado | Media |
| RF-36 | Registrar devoluciones y garantías | Media |
| RF-37 | Listar cuentas por cobrar por paciente | Alta |

### Órdenes de trabajo

| Código | Requerimiento | Prioridad |
|---|---|---|
| RF-38 | Crear orden con receta, montura, lunas, fecha prometida y observaciones | Alta |
| RF-39 | Seguir estados: registrada, en laboratorio, en montaje, control de calidad, lista, entregada | Alta |
| RF-40 | Imprimir la orden para el taller o laboratorio | Alta |
| RF-41 | Alertar órdenes atrasadas respecto a la fecha prometida | Media |

### Compras, reportes, citas y web

| Código | Requerimiento | Prioridad |
|---|---|---|
| RF-42 | Gestionar proveedores y laboratorios, órdenes de compra y recepción parcial | Media |
| RF-43 | Reporte de ventas por día, vendedor, calidad de luna y método de pago | Media |
| RF-44 | Reporte de margen por calidad y de medidas sin rotación | Media |
| RF-45 | Tablero con ventas del día, órdenes pendientes y stock crítico | Media |
| RF-46 | Agenda de citas por optometrista | Baja |
| RF-47 | Recordatorios por WhatsApp o correo: trabajo listo y control anual | Baja |
| RF-48 | Página web pública con catálogo, reserva de citas y consulta del estado del pedido por código | Baja |

Transversal: usuarios con roles (administrador, optometrista, vendedor) y permisos por módulo.

## Requerimientos no funcionales

| Código | Categoría | Requerimiento |
|---|---|---|
| RNF-01 | Seguridad | Acceso con usuario y contraseña cifrada (hash bcrypt o argon2), sesión con expiración y bloqueo tras 5 intentos fallidos |
| RNF-02 | Seguridad | Control de acceso por roles: solo el optometrista registra recetas e historial; el vendedor y el administrador los consultan |
| RNF-03 | Seguridad | Tráfico cifrado con HTTPS (TLS) y datos sensibles protegidos en base de datos |
| RNF-04 | Privacidad | Cumplir la ley de protección de datos personales del país (en Perú, Ley 29733), con consentimiento del paciente registrado |
| RNF-05 | Auditoría | Registrar quién creó o modificó cada receta, venta y movimiento de stock, y cuándo |
| RNF-06 | Integridad | Movimientos de stock en transacciones: no puede quedar stock negativo ni una venta sin su descuento de stock |
| RNF-07 | Rendimiento | Búsquedas y pantallas principales responden en menos de 2 segundos con 50 000 pacientes |
| RNF-08 | Disponibilidad | 99.5 % de disponibilidad mensual en horario de atención |
| RNF-09 | Respaldo | Copia de seguridad automática diaria, retenida 30 días, con prueba de restauración mensual |
| RNF-10 | Usabilidad | Registrar una receta en menos de 2 minutos; interfaz en español, apta para pantalla táctil |
| RNF-11 | Compatibilidad | Funciona en Chrome, Edge y Firefox actuales, en PC, tablet y celular (diseño responsive) |
| RNF-12 | Escalabilidad | Soporta varias sedes con stock independiente sin cambiar la arquitectura |
| RNF-13 | Mantenibilidad | Código en repositorio Git, pruebas automatizadas del módulo de inventario y ventas, documentación de la API |
| RNF-14 | Portabilidad | Despliegue en contenedores Docker para moverlo entre proveedores de nube |
| RNF-15 | SEO (web pública) | Páginas públicas indexables, carga inicial menor a 3 segundos en móvil |

## Contexto del negocio

Una luna en inventario se identifica por calidad, tipo de visión, esfera, cilindro e índice/material. Dos lunas *blue protect* con medidas distintas son productos de stock diferentes.

| Calidad | Qué es | Implicación para el sistema |
|---|---|---|
| Resina antireflex | Luna orgánica (CR-39) con antirreflejo | Mayor rotación; precio base |
| Blue protect | Resina con filtro de luz azul y antirreflejo | Precio intermedio; medir crecimiento |
| Fotomatic blue | Fotocromática con filtro azul | Mayor costo y margen; riesgo de stock inmovilizado |

**Lunas de stock y de laboratorio.** Las medidas frecuentes (por ejemplo esfera -4.00 a +4.00 y cilindro hasta -2.00, en pasos de 0.25) se compran terminadas. Las medidas altas, bifocales y progresivos se piden al laboratorio. El sistema descuenta stock cuando existe o genera un pedido al laboratorio cuando no.

**Flujo operativo:** registro o búsqueda del paciente → examen y receta (OD/OI) → cotización de montura y lunas → adelanto y orden de trabajo → lunas del stock o del laboratorio → biselado, montaje y control de calidad → aviso al paciente, cobro del saldo y entrega.

## Preguntas abiertas

- Rangos de esfera y cilindro que se manejan en stock por cada calidad. Se configuran en Inventario → Calidades; mientras tanto, esfera -4.00 a +4.00 y cilindro hasta -2.00.
- Confirmar que el stock de lunas se cuenta por unidad, como quedó en el sistema, y no por par.
- Proveedor OSE/PSE para la facturación electrónica SUNAT.
- Validar la problemática con optometrista, vendedor y administrador.
