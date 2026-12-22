import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PrismaRefreshTokenStore implements RefreshTokenStore {
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const token = await this.prisma.refreshToken.findUnique({ where: { id } });
    if (!token) return undefined;
    return {
      id: token.id,
      familyId: token.familiaId,
      userId: token.usuarioId,
      createdAt: token.creadoEn,
      expiresAt: token.expiraEn,
      familyExpiresAt: token.familiaExpiraEn,
      ...(token.usadoEn && { usedAt: token.usadoEn }),
      ...(token.claims !== null && {
        claims: token.claims as Record<string, unknown>,
      }),
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.prisma.refreshToken.create({
      data: {
        id: record.id,
        familiaId: record.familyId,
        usuarioId: record.userId,
        creadoEn: record.createdAt,
        expiraEn: record.expiresAt,
        familiaExpiraEn: record.familyExpiresAt,
        usadoEn: record.usedAt,
        claims: record.claims as Prisma.InputJsonObject | undefined,
      },
    });
    await this.borrarVencidos(record.createdAt);
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id, usadoEn: null },
      data: { usadoEn: at },
    });
    return count === 1;
  }

  async revokeRefreshTokenFamily(familiaId: string): Promise<void> {
    await this.prisma.sesionRevocada.createMany({
      data: [{ familiaId }],
      skipDuplicates: true,
    });
  }

  async isRefreshTokenFamilyRevoked(familiaId: string): Promise<boolean> {
    return (
      (await this.prisma.sesionRevocada.count({ where: { familiaId } })) > 0
    );
  }

  async revokeUserRefreshTokens(usuarioId: string): Promise<void> {
    const familias = await this.prisma.refreshToken.findMany({
      where: { usuarioId },
      distinct: ['familiaId'],
      select: { familiaId: true },
    });
    await this.prisma.sesionRevocada.createMany({
      data: familias,
      skipDuplicates: true,
    });
  }

  /** Una familia vencida ya no sirve, y su revocación tampoco. */
  private async borrarVencidos(ahora: Date) {
    const vencidos = await this.prisma.refreshToken.findMany({
      where: { familiaExpiraEn: { lte: ahora } },
      distinct: ['familiaId'],
      select: { familiaId: true },
      take: 100,
    });
    if (vencidos.length === 0) return;
    const familiaId = { in: vencidos.map((v) => v.familiaId) };
    await this.prisma.$transaction([
      this.prisma.refreshToken.deleteMany({ where: { familiaId } }),
      this.prisma.sesionRevocada.deleteMany({ where: { familiaId } }),
    ]);
  }
}
