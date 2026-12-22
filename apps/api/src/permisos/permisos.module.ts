import { Module } from '@nestjs/common';
import { AuthorizationModule } from '@nestjs/authorization';
import { PermisosPolicy } from './permiso.decorator.js';

@Module({
  imports: [AuthorizationModule.forRoot({ policies: [PermisosPolicy] })],
})
export class PermisosModule {}
