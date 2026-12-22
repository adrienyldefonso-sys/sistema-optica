import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { leerConfig } from '../comun/config.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuth } from './jwt-auth.js';
import { PrismaRefreshTokenStore } from './refresh-token.store.js';

@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      useFactory: () => ({
        accessToken: {
          key: leerConfig().JWT_SECRET,
          issuer: 'aresvision-api',
          audience: 'aresvision',
          ttl: '15m',
        },
        // La sesión vence tras 12 horas sin uso, y a los 7 días en todo caso.
        refreshToken: { ttl: '12h', absoluteTtl: '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuth, PrismaRefreshTokenStore],
})
export class AuthModule {}
