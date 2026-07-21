import { Controller, Post, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { DigestsService } from './digests.service';

@ApiTags('digests')
@Controller('digests')
export class DigestsController {
  constructor(private readonly service: DigestsService) {}

  @Post()
  @ApiOperation({ summary: 'Generate a new daily digest' })
  generate() {
    return this.service.generate();
  }

  @Get()
  @ApiOperation({ summary: 'Get all digests' })
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get digest by ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }
}
