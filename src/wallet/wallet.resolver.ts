import { WalletService } from './wallet.service.js';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { TransactionModel } from '../accounts/models/transaction.model.js';
import { DepositInput } from './inputs/deposit.input.js';
import { WithdrawInput } from './inputs/withdraw.input.js';
import { TransferInput } from './inputs/transfer.input.js';

@Resolver()
export class WalletResolver {
  constructor(private readonly walletService: WalletService) {}

  @Mutation(() => TransactionModel)
  async deposit(@Args('input') input: DepositInput): Promise<TransactionModel> {
    return this.walletService.deposit(input);
  }

  @Mutation(() => TransactionModel)
  async withdraw(
    @Args('input') input: WithdrawInput,
  ): Promise<TransactionModel> {
    return this.walletService.withdraw(input);
  }

  @Mutation(() => TransactionModel)
  async transfer(
    @Args('input') input: TransferInput,
  ): Promise<TransactionModel> {
    return this.walletService.transfer(input);
  }
}
