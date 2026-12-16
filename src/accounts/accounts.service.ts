import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AccountModel } from './models/account.model.js';
import { TransactionModel } from './models/transaction.model.js';
import { BalanceService } from './balance.service.js';
import { Prisma, Transaction } from '../generated/prisma/client.js';

@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly balanceService: BalanceService,
  ) {}

  async findByUserId(userId: number): Promise<AccountModel[]> {
    return this.prisma.$transaction(
      async (t) => {
        const accounts = await t.account.findMany({
          where: {
            userId,
          },
          select: {
            id: true,
            currency: true,
          },
          orderBy: {
            id: 'asc',
          },
        });

        if (accounts.length === 0) {
          return [];
        }

        const accountIds = accounts.map((account) => account.id);

        const transactions = await t.transaction.findMany({
          where: {
            OR: [
              {
                accountFromId: {
                  in: accountIds,
                },
              },
              {
                accountToId: {
                  in: accountIds,
                },
              },
            ],
          },
          orderBy: [
            {
              createdAt: 'desc',
            },
            {
              id: 'desc',
            },
          ],
        });

        const transactionsByAccountId = new Map<number, Transaction[]>();

        for (const accountId of accountIds) {
          transactionsByAccountId.set(accountId, []);
        }

        for (const transaction of transactions) {
          if (transaction.accountFromId !== null) {
            transactionsByAccountId
              .get(transaction.accountFromId)
              ?.push(transaction);
          }

          if (
            transaction.accountToId !== null &&
            transaction.accountToId !== transaction.accountFromId
          ) {
            transactionsByAccountId
              .get(transaction.accountToId)
              ?.push(transaction);
          }
        }

        return accounts.map((account) => {
          const accountTransactions =
            transactionsByAccountId.get(account.id) ?? [];

          const { balance, available } = this.balanceService.calculate(
            account.id,
            accountTransactions,
          );

          return {
            id: account.id,
            currency: account.currency,
            balance: balance.toFixed(2),
            available: available.toFixed(2),
            transactions: accountTransactions.map((transaction) =>
              this.toTransactionModel(transaction),
            ),
          };
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  }

  private toTransactionModel(transaction: Transaction): TransactionModel {
    return {
      id: transaction.id,
      accountFromId: transaction.accountFromId,
      accountToId: transaction.accountToId,
      amount: transaction.amount.toFixed(2),
      status: transaction.status,
      parentId: transaction.parentId,
      createdAt: transaction.createdAt,
    };
  }
}
