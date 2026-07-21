import { Module } from '@nestjs/common';
import { IngestionService } from './ingestion.service';
import { IngestionController } from './ingestion.controller';
import { InterestsModule } from '../interests/interests.module';
import { RelevanceModule } from '../relevance/relevance.module';
import { RedditContentModule } from '../reddit-content/reddit-content.module';

@Module({
  imports: [InterestsModule, RelevanceModule, RedditContentModule],
  controllers: [IngestionController],
  providers: [IngestionService],
})
export class IngestionModule {}
