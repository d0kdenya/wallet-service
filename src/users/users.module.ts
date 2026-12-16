import { Module } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UsersResolver } from './users.resolver.js';
import { AccountsModule } from '../accounts/accounts.module.js';
import { StatisticsModule } from '../statistics/statistics.module.js';

@Module({
  imports: [AccountsModule, StatisticsModule],
  providers: [UsersService, UsersResolver],
})
export class UsersModule {}
