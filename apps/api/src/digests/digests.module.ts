import { Module } from '@nestjs/common';
import { DigestsService } from './digests.service';
import { DigestsController } from './digests.controller';
import { SUMMARY_PROVIDER } from './summary-provider.interface';
import { LocalSummaryProvider } from './local-summary.provider';

@Module({
  controllers: [DigestsController],
  providers: [
    DigestsService,
    { provide: SUMMARY_PROVIDER, useClass: LocalSummaryProvider },
  ],
})
export class DigestsModule {}
