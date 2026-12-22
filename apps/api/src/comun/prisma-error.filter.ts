import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../generated/prisma/client.js';

/** Traduce los errores conocidos de Prisma a respuestas HTTP; el resto sigue siendo un 500. */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaErrorFilter extends BaseExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    super.catch(this.traducir(error), host);
  }

  private traducir(error: Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case 'P2002':
        return new ConflictException('Ya existe un registro con esos datos');
      case 'P2003':
        return new BadRequestException(
          'El registro hace referencia a otro que no existe',
        );
      case 'P2025':
        return new NotFoundException('No se encontró el registro');
      default:
        return error;
    }
  }
}
