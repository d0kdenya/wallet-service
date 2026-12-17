import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { BalanceService } from '../accounts/balance.service.js';
import { DepositInput } from './inputs/deposit.input.js';
import { TransactionModel } from '../accounts/models/transaction.model.js';
import { validateAccountId } from '../common/validators/account.validator.js';
import { parseAmount } from '../common/utils/money.util.js';
import { Prisma, TransactionStatus } from '../generated/prisma/client.js';
import { LockedAccount } from './types/locked-account.type.js';
import { toTransactionModel } from '../common/mappers/transaction.mapper.js';
import { TransferInput } from './inputs/transfer.input.js';
import { WithdrawInput } from './inputs/withdraw.input.js';

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly balanceService: BalanceService,
  ) {}

  async deposit(input: DepositInput): Promise<TransactionModel> {
    validateAccountId(input.accountId);

    const amount = parseAmount(input.amount);

    return this.prisma.$transaction(
      async (t) => {
        await this.lockAccounts(t, [input.accountId]);

        const transaction = await t.transaction.create({
          data: {
            accountFromId: null,
            accountToId: input.accountId,
            amount,
            status: TransactionStatus.COMPLETED,
          },
        });

        return toTransactionModel(transaction);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      },
    );
  }

  async withdraw(input: WithdrawInput): Promise<TransactionModel> {
    validateAccountId(input.accountId);

    const amount = parseAmount(input.amount);

    return this.prisma.$transaction(
      async (t) => {
        await this.lockAccounts(t, [input.accountId]);

        await this.ensureSufficientFunds(t, input.accountId, amount);

        const transaction = await t.transaction.create({
          data: {
            accountFromId: input.accountId,
            accountToId: null,
            amount,
            status: TransactionStatus.COMPLETED,
          },
        });

        return toTransactionModel(transaction);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      },
    );
  }

  async transfer(input: TransferInput): Promise<TransactionModel> {
    validateAccountId(input.accountFromId);
    validateAccountId(input.accountToId);

    if (input.accountFromId === input.accountToId) {
      throw new BadRequestException(
        'Source & destination accounts must be different!',
      );
    }

    const amount = parseAmount(input.amount);

    return this.prisma.$transaction(
      async (t) => {
        const accounts = await this.lockAccounts(t, [
          input.accountFromId,
          input.accountToId,
        ]);

        const accountFrom = accounts.get(input.accountFromId);

        const accountTo = accounts.get(input.accountToId);

        if (!accountFrom || !accountTo) {
          throw new NotFoundException('Account not found!');
        }

        if (accountFrom.currency !== accountTo.currency) {
          throw new BadRequestException(
            'Accounts must have the same currency!',
          );
        }

        await this.ensureSufficientFunds(t, input.accountFromId, amount);

        const transaction = await t.transaction.create({
          data: {
            accountFromId: input.accountFromId,
            accountToId: input.accountToId,
            amount,
            status: TransactionStatus.COMPLETED,
          },
        });

        return toTransactionModel(transaction);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      },
    );
  }

  private async lockAccounts(
    t: Prisma.TransactionClient,
    accountIds: readonly number[],
  ): Promise<Map<number, LockedAccount>> {
    const sortedIds = [...new Set(accountIds)].sort((a, b) => a - b);

    const accounts = await t.$queryRaw<LockedAccount[]>(
      Prisma.sql`
        SELECT id, currency
        FROM accounts
        WHERE id IN (${Prisma.join(sortedIds)})
        ORDER BY id
        FOR UPDATE
      `,
    );

    const accountsById = new Map(
      accounts.map((account) => [account.id, account]),
    );

    for (const accountId of sortedIds) {
      if (!accountsById.has(accountId)) {
        throw new NotFoundException(`Account ${accountId} not found!`);
      }
    }

    return accountsById;
  }

  private async ensureSufficientFunds(
    t: Prisma.TransactionClient,
    accountId: number,
    amount: Prisma.Decimal,
  ): Promise<void> {
    const transaction = await t.transaction.findMany({
      where: {
        OR: [
          {
            accountFromId: accountId,
          },
          {
            accountToId: accountId,
          },
        ],
      },
    });

    const { available } = this.balanceService.calculate(accountId, transaction);

    if (available.lessThan(amount)) {
      throw new BadRequestException('Insufficient available funds');
    }
  }
}
