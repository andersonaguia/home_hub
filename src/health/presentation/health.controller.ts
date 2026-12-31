import {
  Controller,
  Get,
  Inject,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CheckHealth } from '../application/check-health.js';
import { healthResponseSchema, type HealthResponse } from './health.schema.js';

@ApiTags('Infraestrutura')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(@Inject(CheckHealth) private readonly checkHealth: CheckHealth) {}

  @Get()
  @ApiOperation({ summary: 'Estado do hub e de suas dependências' })
  @ApiOkResponse({
    description: 'Todas as dependências respondem',
    standardSchema: healthResponseSchema,
  })
  @ApiServiceUnavailableResponse({
    description: 'Alguma dependência está indisponível',
    standardSchema: healthResponseSchema,
  })
  async get(): Promise<HealthResponse> {
    const report = await this.checkHealth.execute();

    // O motivo da falha vai para o log; a resposta HTTP não expõe detalhes internos.
    for (const [name, check] of Object.entries(report.checks)) {
      if (check.status === 'down') {
        this.logger.error(`Dependência "${name}" indisponível: ${check.error}`);
      }
    }

    const body: HealthResponse = {
      status: report.status,
      checkedAt: report.checkedAt.toISOString(),
      checks: Object.fromEntries(
        Object.entries(report.checks).map(([name, c]) => [name, c.status]),
      ),
    };

    if (report.status !== 'ok') throw new ServiceUnavailableException(body);
    return body;
  }
}
