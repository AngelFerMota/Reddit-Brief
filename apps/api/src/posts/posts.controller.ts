import { Controller, Get, Patch, Param, ParseIntPipe, Query, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PostsService } from './posts.service';
import { PostsQueryDto } from './dto/posts-query.dto';
import { UpdateReadStatusDto } from './dto/update-read-status.dto';

@ApiTags('posts')
@Controller('posts')
export class PostsController {
  constructor(private readonly service: PostsService) {}

  @Get()
  @ApiOperation({ summary: 'Get posts with filters and sorting' })
  findAll(@Query() query: PostsQueryDto) {
    return this.service.findAll(query);
  }

  @Patch(':id/read-status')
  @ApiOperation({ summary: 'Mark post as read or unread' })
  updateReadStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReadStatusDto,
  ) {
    return this.service.updateReadStatus(id, dto.read);
  }
}
