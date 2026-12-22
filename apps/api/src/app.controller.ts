import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { AppService, type HealthStatus } from './app.service.js';

@Controller('health')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  getHealth(): HealthStatus {
    return this.appService.getHealth();
  }
}
