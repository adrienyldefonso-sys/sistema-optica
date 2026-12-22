import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AgendaModule } from './agenda/agenda.module.js';
import { ArticulosModule } from './articulos/articulos.module.js';
import { AuditoriaModule } from './auditoria/auditoria.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CajaModule } from './caja/caja.module.js';
import { ClinicaModule } from './clinica/clinica.module.js';
import { ComprasModule } from './compras/compras.module.js';
import { FacturacionModule } from './facturacion/facturacion.module.js';
import { InventarioModule } from './inventario/inventario.module.js';
import { OrdenesModule } from './ordenes/ordenes.module.js';
import { PacientesModule } from './pacientes/pacientes.module.js';
import { PermisosModule } from './permisos/permisos.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProveedoresModule } from './proveedores/proveedores.module.js';
import { ReportesModule } from './reportes/reportes.module.js';
import { RecordatoriosModule } from './recordatorios/recordatorios.module.js';
import { SedesModule } from './sedes/sedes.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { WebModule } from './web/web.module.js';
import { VentasModule } from './ventas/ventas.module.js';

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
    ComprasModule,
    ReportesModule,
    FacturacionModule,
    AgendaModule,
    RecordatoriosModule,
    WebModule,
    ArticulosModule,
    CajaModule,
    OrdenesModule,
    VentasModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
