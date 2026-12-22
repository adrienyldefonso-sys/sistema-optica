import { Formulario } from "@/componentes/formulario";
import { Aviso, Campo, Panel, Titulo } from "@/componentes/ui";
import { ROLES } from "@/lib/tipos";
import { usuarioActual } from "@/lib/usuario";
import { cambiarPassword } from "./acciones";

export default async function Cuenta() {
  const usuario = await usuarioActual();
  return (
    <div className="flex max-w-md flex-col gap-6">
      <div>
        <Titulo>Mi cuenta</Titulo>
        <p>{usuario.email}</p>
        <p className="text-tenue">
          {ROLES[usuario.rol]} en {usuario.sede.nombre}
        </p>
      </div>
      {usuario.debeCambiarPassword && (
        <Aviso tipo="error">
          Tu contraseña es temporal. Elige una propia para empezar a usar el sistema.
        </Aviso>
      )}
      <Panel titulo="Cambiar contraseña">
        <Formulario accion={cambiarPassword} enviar="Cambiar contraseña">
          <Campo
            etiqueta="Contraseña actual"
            name="actual"
            type="password"
            autoComplete="current-password"
            required
          />
          <Campo
            etiqueta="Contraseña nueva"
            ayuda="Mínimo 10 caracteres."
            name="nueva"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
          <Campo
            etiqueta="Repite la contraseña nueva"
            name="repetida"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
        </Formulario>
      </Panel>
    </div>
  );
}
