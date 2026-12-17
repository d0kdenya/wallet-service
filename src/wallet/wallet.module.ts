import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service.js';
import { AccountsModule } from '../accounts/accounts.module.js';
import { WalletResolver } from './wallet.resolver.js';

@Module({
  imports: [AccountsModule],
  providers: [WalletResolver, WalletService],
  exports: [WalletService],
})
export class WalletModule {}
