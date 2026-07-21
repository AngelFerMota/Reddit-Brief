import { Controller, Get, Put, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { UpdateSettingDto } from './dto/update-setting.dto';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly service: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all application settings' })
  findAll() {
    return this.service.findAll();
  }

  @Put(':key')
  @ApiOperation({ summary: 'Update a setting' })
  upsert(@Param('key') key: string, @Body() dto: UpdateSettingDto) {
    return this.service.upsert(key, dto.value);
  }
}
