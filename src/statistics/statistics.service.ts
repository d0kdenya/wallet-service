import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { MonthlyStatModel } from './models/monthly-stat.model.js';
import { TransactionStatus } from '../generated/prisma/enums.js';
import { MonthlyTotals } from './types/monthly-totals.type.js';
import { Prisma } from '../generated/prisma/client.js';

@Injectable()
export class StatisticsService {
  constructor(private readonly prisma: PrismaService) {}

  async findMonthlyStatsByUserId(userId: number): Promise<MonthlyStatModel[]> {
    const transactions = await this.prisma.transaction.findMany({
      where: {
        status: TransactionStatus.COMPLETED,
        OR: [
          {
            accountFrom: {
              is: {
                userId,
              },
            },
          },
          {
            accountTo: {
              is: {
                userId,
              },
            },
          },
        ],
      },
      select: {
        amount: true,
        createdAt: true,
        accountFrom: {
          select: {
            userId: true,
            currency: true,
          },
        },
        accountTo: {
          select: {
            userId: true,
            currency: true,
          },
        },
      },
    });

    const monthlyStats = new Map<string, MonthlyTotals>();

    for (const transaction of transactions) {
      const isOutgoing = transaction.accountFrom?.userId === userId;

      const isIncoming = transaction.accountTo?.userId === userId;

      if (isOutgoing && isIncoming) {
        continue;
      }

      const account = isIncoming
        ? transaction.accountTo
        : transaction.accountFrom;

      if (!account) {
        continue;
      }

      const month = transaction.createdAt.toISOString().slice(0, 7);

      const currency = account.currency;
      const key = `${month}:${currency}`;

      const stats = monthlyStats.get(key) ?? {
        month,
        currency,
        income: new Prisma.Decimal(0),
        expense: new Prisma.Decimal(0),
        count: 0,
      };

      if (isIncoming) {
        stats.income = stats.income.plus(transaction.amount);
      }

      if (isOutgoing) {
        stats.expense = stats.expense.plus(transaction.amount);
      }

      stats.count += 1;

      monthlyStats.set(key, stats);
    }

    return Array.from(monthlyStats.values())
      .sort(
        (a, b) =>
          a.month.localeCompare(b.month) ||
          a.currency.localeCompare(b.currency),
      )
      .map((stats) => ({
        month: stats.month,
        currency: stats.currency,
        income: stats.income.toFixed(2),
        expense: stats.expense.toFixed(2),
        count: stats.count,
      }));
  }
}
