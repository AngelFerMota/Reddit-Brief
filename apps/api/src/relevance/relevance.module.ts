import { Module } from '@nestjs/common';
import { RelevanceService } from './relevance.service';

@Module({
  providers: [RelevanceService],
  exports: [RelevanceService],
})
export class RelevanceModule {}
