import { Module } from '@nestjs/common';
import { StatisticsService } from './statistics.service.js';

@Module({
  providers: [StatisticsService],
  exports: [StatisticsService],
})
export class StatisticsModule {}
