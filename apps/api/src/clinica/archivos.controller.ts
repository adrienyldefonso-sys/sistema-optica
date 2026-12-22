import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type ArchivoDto,
  archivoSchema,
  TAMANO_MAXIMO,
} from './archivos.dto.js';
import { ArchivosService } from './archivos.service.js';

@Controller()
export class ArchivosController {
  constructor(private readonly archivos: ArchivosService) {}

  @Permiso('clinica', 'ver')
  @Get('pacientes/:id/archivos')
  listar(@Param('id', { schema: idSchema }) pacienteId: string) {
    return this.archivos.listar(pacienteId);
  }

  @Permiso('clinica', 'ver')
  @Get('archivos/:id')
  async descargar(@Param('id', { schema: idSchema }) id: string) {
    const { nombre, tipo, contenido } = await this.archivos.contenido(id);
    return new StreamableFile(contenido, {
      type: tipo,
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(nombre)}`,
    });
  }

  /** Según la categoría, el servicio exige además `clinica` en `gestionar`. */
  @Permiso('pacientes', 'gestionar')
  @Post('pacientes/:id/archivos')
  @UseInterceptors(
    FileInterceptor('archivo', {
      limits: { fileSize: TAMANO_MAXIMO, files: 1 },
    }),
  )
  subir(
    @Param('id', { schema: idSchema }) pacienteId: string,
    @Body({ schema: archivoSchema }) { categoria }: ArchivoDto,
    @UploadedFile() archivo?: { originalname: string; buffer: Buffer },
  ) {
    return this.archivos.subir(pacienteId, categoria, archivo);
  }

  @Permiso('clinica', 'gestionar')
  @Delete('archivos/:id')
  @HttpCode(204)
  borrar(@Param('id', { schema: idSchema }) id: string) {
    return this.archivos.borrar(id);
  }
}
