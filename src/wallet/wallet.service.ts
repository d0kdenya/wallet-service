import {
  BadRequestException,
  ConflictException,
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
import { WalletOperation } from '../accounts/types/wallet-operation.type.js';
import { validateIdempotencyKey } from '../common/validators/idempotency-key.validator.js';

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly balanceService: BalanceService,
  ) {}

  async deposit(input: DepositInput): Promise<TransactionModel> {
    validateAccountId(input.accountId);

    return this.executeOperation({
      accountFromId: null,
      accountToId: input.accountId,
      amount: parseAmount(input.amount),
      idempotencyKey: validateIdempotencyKey(input.idempotencyKey),
    });
  }

  async withdraw(input: WithdrawInput): Promise<TransactionModel> {
    validateAccountId(input.accountId);

    return this.executeOperation({
      accountFromId: input.accountId,
      accountToId: null,
      amount: parseAmount(input.amount),
      idempotencyKey: validateIdempotencyKey(input.idempotencyKey),
    });
  }

  async transfer(input: TransferInput): Promise<TransactionModel> {
    validateAccountId(input.accountFromId);
    validateAccountId(input.accountToId);

    if (input.accountFromId === input.accountToId) {
      throw new BadRequestException(
        'Source & destination accounts must be different!',
      );
    }

    return this.executeOperation({
      accountFromId: input.accountFromId,
      accountToId: input.accountToId,
      amount: parseAmount(input.amount),
      idempotencyKey: validateIdempotencyKey(input.idempotencyKey),
    });
  }

  private async executeOperation(
    operation: WalletOperation,
  ): Promise<TransactionModel> {
    return this.prisma.$transaction(
      async (t): Promise<TransactionModel> => {
        if (operation.idempotencyKey !== null) {
          const existing = await this.findExistingTransaction(t, operation);

          if (existing !== null) {
            return existing;
          }
        }

        const accountIds = [
          operation.accountFromId,
          operation.accountToId,
        ].filter((id): id is number => id !== null);

        const accounts = await this.lockAccounts(t, accountIds);

        if (
          operation.accountFromId !== null &&
          operation.accountToId !== null
        ) {
          const accountFrom = accounts.get(operation.accountFromId);
          const accountTo = accounts.get(operation.accountToId);

          if (!accountFrom || !accountTo) {
            throw new NotFoundException('Account not found!');
          }

          if (accountFrom.currency !== accountTo.currency) {
            throw new BadRequestException(
              'Accounts must have the same currency!',
            );
          }
        }

        if (operation.accountFromId !== null) {
          await this.ensureSufficientFunds(
            t,
            operation.accountFromId,
            operation.amount,
          );
        }

        const transaction = await t.transaction.create({
          data: {
            accountFromId: operation.accountFromId,
            accountToId: operation.accountToId,
            amount: operation.amount,
            idempotencyKey: operation.idempotencyKey,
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

  private async findExistingTransaction(
    t: Prisma.TransactionClient,
    operation: WalletOperation,
  ): Promise<TransactionModel | null> {
    const key = operation.idempotencyKey;

    if (key === null) {
      return null;
    }

    await t.$queryRaw<{ locked: number }[]>(
      Prisma.sql`
        SELECT 1 AS locked
        FROM pg_advisory_xact_lock(
          hashtextextended(
            ${`wallet:${key}`}::text,
            0::bigint
          )
        )
      `,
    );

    const existing = await t.transaction.findUnique({
      where: {
        idempotencyKey: key,
      },
    });

    if (existing === null) {
      return null;
    }

    if (
      existing.accountFromId !== operation.accountFromId ||
      existing.accountToId !== operation.accountToId ||
      !existing.amount.equals(operation.amount)
    ) {
      throw new ConflictException(
        'Idempotency key has already been used with different params!',
      );
    }

    return toTransactionModel(existing);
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
