import { Module } from '@nestjs/common';
import { AccountsService } from './accounts.service.js';
import { BalanceService } from './balance.service.js';

@Module({
  providers: [AccountsService, BalanceService],
  exports: [AccountsService, BalanceService],
})
export class AccountsModule {}
