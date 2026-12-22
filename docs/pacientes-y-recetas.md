# Pacientes, historial clínico y recetas

Cubre RF-01 a RF-15. RF-16 (generar cotización y orden desde la receta) se completa en los módulos de ventas y órdenes.

## Quién hace qué

| | Optometrista | Vendedor | Administrador |
|---|---|---|---|
| Datos del paciente, apoderado y consentimiento | registra | registra | registra |
| Antecedentes, consultas y recetas, también las externas | registra | consulta | consulta |
| Adjuntar un consentimiento firmado | sí | sí | sí |
| Adjuntar otros archivos y borrar archivos | sí | | |

## Reglas

- **Documento**: DNI, carné de extranjería o pasaporte. No se repite.
- **Menores de 18**: necesitan apoderado, que es otro `Paciente`. Se enlaza por su documento; si el nombre no coincide con el registrado, se rechaza.
- **Consentimiento**: `consentimientoEn` guarda cuándo se dio. Si falta, la ficha lo avisa pero no impide atender.
- **Búsqueda**: la columna `Paciente.busqueda` la escribe un trigger. Desde otro módulo usa `coincide(texto)` de `pacientes.service.ts`.
- **Cilindro siempre negativo**, como en el inventario de lunas. El formulario transpone las recetas escritas en positivo.
- **Medidas**: esfera, cilindro, adición y prisma en pasos de 0.25; eje de 0 a 180, obligatorio si hay cilindro; adición obligatoria en bifocales y progresivos.
- **Vencimiento**: se sugiere un año después de la fecha de la receta.
- **Correcciones**: quedan en la auditoría. Una receta con orden de trabajo ya no se modifica; se registra otra.
- **Archivos**: PDF, JPG, PNG o WebP de hasta 8 MB, guardados en la base de datos para que entren en la misma copia de seguridad.

## Para ventas y órdenes de trabajo

- El historial ya muestra las ventas (salvo cotizaciones) y sus órdenes en cuanto existan filas en `Venta` y `OrdenTrabajo`.
- Los botones para cotizar y crear la orden van en `apps/web/src/app/(interno)/recetas/[id]/page.tsx`.
