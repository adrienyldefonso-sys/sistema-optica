import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AgendaModule } from './agenda/agenda.module.js';
import { AuditoriaModule } from './auditoria/auditoria.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ClinicaModule } from './clinica/clinica.module.js';
import { InventarioModule } from './inventario/inventario.module.js';
import { PacientesModule } from './pacientes/pacientes.module.js';
import { PermisosModule } from './permisos/permisos.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProveedoresModule } from './proveedores/proveedores.module.js';
import { RecordatoriosModule } from './recordatorios/recordatorios.module.js';
import { SedesModule } from './sedes/sedes.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { WebModule } from './web/web.module.js';

@Module({
  imports: [
    PrismaModule,
    // El orden importa: primero se identifica al usuario, luego se ven sus permisos.
    AuthModule,
    PermisosModule,
    UsuariosModule,
    SedesModule,
    AuditoriaModule,
    PacientesModule,
    ClinicaModule,
    InventarioModule,
    ProveedoresModule,
    AgendaModule,
    RecordatoriosModule,
    WebModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
