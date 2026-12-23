# Copias de seguridad

Cubre RNF-09. Con el sistema en Docker, el servicio `respaldo` copia toda la base cada día a las 2 a. m. de Lima, también las recetas y los archivos adjuntos. Guarda cada copia 30 días en la carpeta `respaldos/`. La hora y los días se cambian con `RESPALDO_HORA` y `RESPALDO_DIAS` en `.env`.

Abajo, `dc` es `docker compose -f docker-compose.yml -f docker-compose.app.yml`.

- **Copiar en este momento**, por ejemplo antes de actualizar: `dc run --rm respaldo ahora`
- **Saber si está funcionando**: `dc ps` muestra `respaldo` como `unhealthy` si pasan más de 26 horas sin una copia nueva.

## Guardarlas fuera del servidor

La carpeta está en el mismo equipo que la base: si se pierde el disco, se pierden las dos. Copia `respaldos/` a otro lugar todos los días. Contiene datos de pacientes sin cifrar, así que ese lugar debe ser privado.

## Probar una copia, una vez al mes

Se restaura en una base aparte, sin tocar la que está en uso, y muestra cuántos pacientes, recetas, ventas y lunas tiene:

```bash
dc run --rm --entrypoint sh respaldo /scripts/restaurar.sh /respaldos/ARCHIVO.dump prueba
dc run --rm --entrypoint dropdb respaldo prueba    # al terminar
```

## Volver a una copia

Lo registrado después de esa copia no estará. La base actual no se borra: queda con otro nombre.

```bash
dc stop web api respaldo
dc run --rm --entrypoint sh respaldo /scripts/restaurar.sh /respaldos/ARCHIVO.dump recuperada
dc run --rm --entrypoint psql respaldo -d postgres \
  -c 'ALTER DATABASE aresvision RENAME TO aresvision_anterior' \
  -c 'ALTER DATABASE recuperada RENAME TO aresvision'
dc up -d
```
