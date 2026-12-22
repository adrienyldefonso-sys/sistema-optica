import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { leerConfig } from './comun/config.js';
import { configurarApp } from './comun/configurar-app.js';

async function bootstrap() {
  const config = leerConfig();
  const app = await NestFactory.create(AppModule);
  configurarApp(app);
  app.enableCors({ origin: config.WEB_ORIGIN });
  app.enableShutdownHooks();

  if (config.NODE_ENV !== 'production') {
    const documento = new DocumentBuilder()
      .setTitle('AresVision API')
      .addBearerAuth()
      .addSecurityRequirements('bearer')
      .build();
    SwaggerModule.setup('api/docs', app, () =>
      SwaggerModule.createDocument(app, documento),
    );
  }

  await app.listen(config.PORT);
}
await bootstrap();
