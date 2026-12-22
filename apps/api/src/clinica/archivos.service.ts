import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import type { CategoriaArchivo } from '../generated/prisma/enums.js';
import type { Prisma } from '../generated/prisma/client.js';
import { tienePermiso } from '../permisos/matriz.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { tipoDe } from './archivos.dto.js';

/** Todo menos el contenido. */
const select = {
  id: true,
  pacienteId: true,
  categoria: true,
  nombre: true,
  tipo: true,
  tamano: true,
  subidoEn: true,
  subidoPor: { select: { nombre: true } },
} satisfies Prisma.ArchivoSelect;

@Injectable()
export class ArchivosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contexto: AuthenticationContext<UsuarioSesion>,
  ) {}

  listar(pacienteId: string) {
    return this.prisma.archivo.findMany({
      where: { pacienteId },
      select,
      orderBy: { subidoEn: 'desc' },
    });
  }

  contenido(id: string) {
    return this.prisma.archivo.findUniqueOrThrow({
      where: { id },
      select: { nombre: true, tipo: true, contenido: true },
    });
  }

  subir(
    pacienteId: string,
    categoria: CategoriaArchivo,
    archivo?: { originalname: string; buffer: Buffer },
  ) {
    const { id: subidoPorId, rol } = this.contexto.requireUser();
    // El vendedor registra pacientes, así que también su consentimiento firmado.
    if (
      categoria !== 'CONSENTIMIENTO' &&
      !tienePermiso(rol, 'clinica', 'gestionar')
    ) {
      throw new ForbiddenException();
    }
    if (!archivo?.buffer.length) {
      throw new BadRequestException('Elige un archivo.');
    }
    const contenido = new Uint8Array(archivo.buffer);
    const tipo = tipoDe(contenido);
    if (!tipo) {
      throw new BadRequestException(
        'Solo se admiten archivos PDF, JPG, PNG o WebP.',
      );
    }
    return this.prisma.transaccion((tx) =>
      tx.archivo.create({
        data: {
          pacienteId,
          categoria,
          nombre: nombreDe(archivo.originalname),
          tipo,
          tamano: contenido.length,
          contenido,
          subidoPorId,
        },
        select,
      }),
    );
  }

  async borrar(id: string) {
    await this.prisma.transaccion((tx) =>
      tx.archivo.delete({ where: { id }, select: { id: true } }),
    );
  }
}

/** Multer entrega el nombre en latin1 aunque el navegador lo mande en UTF-8. */
function nombreDe(original: string) {
  const nombre = Buffer.from(original, 'latin1')
    .toString('utf8')
    .replace(/\p{C}/gu, '')
    .trim();
  return nombre.slice(-120) || 'archivo';
}
