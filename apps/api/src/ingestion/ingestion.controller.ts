import { Controller, Post, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { IngestionService } from './ingestion.service';

@ApiTags('ingestion-runs')
@Controller('ingestion-runs')
export class IngestionController {
  constructor(private readonly service: IngestionService) {}

  @Post()
  @ApiOperation({ summary: 'Trigger a manual ingestion run' })
  run() {
    return this.service.run();
  }

  @Get()
  @ApiOperation({ summary: 'Get ingestion run history' })
  findAll() {
    return this.service.findAll();
  }
}
