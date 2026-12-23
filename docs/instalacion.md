# Instalación

El sistema se abre en el navegador y se puede instalar como aplicación en cada equipo. Los datos están en un solo lugar.

| | Servidor con dominio (recomendado) | Una sola PC de la óptica |
|---|---|---|
| Quién lo usa | Todos los equipos, también celulares, desde cualquier lugar | Solo esa PC |
| Web pública para clientes | Sí | No |
| Si la PC se malogra o la roban | No se pierde nada: se entra desde otra | Se pierde todo lo que no esté en una copia externa |
| Si se corta internet en la óptica | No se puede usar hasta que vuelva, salvo con datos del celular | Sigue funcionando |
| Costo | Servidor y dominio | Ninguno |

## En un servidor

1. Contrata un servidor con Ubuntu 24.04 y 2 GB de memoria o más, y un dominio.
2. En el panel del dominio crea un registro `A` que apunte a la dirección IP del servidor. Abre los puertos 80 y 443, y ningún otro salvo el 22 para administrarlo.
3. En el servidor instala Docker con [los pasos oficiales](https://docs.docker.com/engine/install/ubuntu/), descarga el repositorio y ejecuta:

   ```bash
   ./scripts/instalar.sh
   ```

Pregunta el dominio y los datos del primer administrador, y crea las demás claves. El certificado HTTPS se obtiene y se renueva solo.

## En una sola PC

1. Instala [Docker Desktop](https://docs.docker.com/desktop/) y [Git](https://git-scm.com/downloads). En Docker Desktop activa que se abra al iniciar sesión.
2. Descarga el repositorio y, en Git Bash, ejecuta `./scripts/instalar.sh`. Deja el dominio vacío.
3. Abre `http://localhost:3000/inicio`.

## Instalar la aplicación en cada equipo

Entra al sistema con Chrome o Edge y pulsa el icono de instalar que aparece en la barra de direcciones, o la opción de instalar del menú del navegador. Queda con su icono y se abre en su propia ventana. En un celular, usa «Agregar a la pantalla de inicio».

## Después de instalar

- Crea una cuenta por persona en **Usuarios**. No compartan una: la auditoría registra quién hizo cada cosa.
- Guarda el archivo `.env` en un lugar seguro. Tiene las claves del sistema.
- Configura dónde se guardan [las copias de seguridad](copias-de-seguridad.md) fuera del equipo.

## Actualizar

```bash
git pull
./scripts/instalar.sh
```

Hace una copia de seguridad antes de cambiar nada y conserva la configuración.
