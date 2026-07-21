import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { InterestsModule } from './interests/interests.module';
import { PostsModule } from './posts/posts.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { DigestsModule } from './digests/digests.module';
import { SettingsModule } from './settings/settings.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    InterestsModule,
    PostsModule,
    IngestionModule,
    DigestsModule,
    SettingsModule,
    HealthModule,
  ],
})
export class AppModule {}
