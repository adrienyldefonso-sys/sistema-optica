import { NestFactory } from '@nestjs/core';
import { z } from 'zod';
import { AppModule } from './app.module.js';
import { correo } from './auth/auth.dto.js';
import { cifrarPassword, nuevaPassword } from './auth/passwords.js';
import { PrismaService } from './prisma/prisma.service.js';

/** Crea la sede principal y el primer administrador. Repetirla no cambia nada. */
const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
try {
  const prisma = app.get(PrismaService);
  if (await prisma.usuario.count({ where: { rol: 'ADMINISTRADOR' } })) {
    console.log('Ya existe un administrador: no hay nada que crear.');
  } else {
    const datos = z
      .object({
        ADMIN_NOMBRE: z.string().min(2).default('Administrador'),
        ADMIN_EMAIL: correo,
        ADMIN_PASSWORD: nuevaPassword,
      })
      .safeParse(process.env);
    if (!datos.success) {
      throw new Error(
        `Faltan los datos del administrador:\n${z.prettifyError(datos.error)}`,
      );
    }
    const { ADMIN_NOMBRE, ADMIN_EMAIL, ADMIN_PASSWORD } = datos.data;
    const passwordHash = await cifrarPassword(ADMIN_PASSWORD);
    await prisma.transaccionSistema(async (tx) => {
      const sede =
        (await tx.sede.findFirst()) ??
        (await tx.sede.create({
          data: {
            nombre: 'Sede principal',
            direccion: 'Av. San Martín (ref. Mercado 10 de Canto Grande)',
          },
        }));
      await tx.usuario.create({
        data: {
          nombre: ADMIN_NOMBRE,
          email: ADMIN_EMAIL,
          passwordHash,
          rol: 'ADMINISTRADOR',
          sedeId: sede.id,
        },
      });
    });
    console.log(`Administrador creado: ${ADMIN_EMAIL}`);
  }
} finally {
  await app.close();
}
