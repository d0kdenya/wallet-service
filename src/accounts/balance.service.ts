import {
  Prisma,
  Transaction,
  TransactionStatus,
} from '../generated/prisma/client.js';
import { AccountBalance } from './types/account-balance.type.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BalanceService {
  calculate(
    accountId: number,
    transactions: readonly Transaction[],
  ): AccountBalance {
    let balance = new Prisma.Decimal(0);
    let reserved = new Prisma.Decimal(0);

    const childrenByParentId = new Map<number, Transaction[]>();

    for (const transaction of transactions) {
      if (transaction.parentId !== null) {
        const children = childrenByParentId.get(transaction.parentId) ?? [];

        children.push(transaction);

        childrenByParentId.set(transaction.parentId, children);
      }

      if (transaction.status !== TransactionStatus.COMPLETED) {
        continue;
      }

      if (transaction.accountToId === accountId) {
        balance = balance.plus(transaction.amount);
      }

      if (transaction.accountFromId === accountId) {
        balance = balance.minus(transaction.amount);
      }
    }

    for (const transaction of transactions) {
      if (
        transaction.status !== TransactionStatus.HELD ||
        transaction.accountFromId !== accountId
      ) {
        continue;
      }

      const children = childrenByParentId.get(transaction.id) ?? [];

      const remaining = this.calculateRemainingHold(transaction, children);

      reserved = reserved.plus(remaining);
    }

    return {
      accountId,
      balance,
      available: balance.minus(reserved),
    };
  }

  private calculateRemainingHold(
    hold: Transaction,
    children: Transaction[],
  ): Prisma.Decimal {
    let captured = new Prisma.Decimal(0);

    for (const child of children) {
      if (
        child.accountFromId !== hold.accountFromId ||
        child.accountToId !== hold.accountToId
      ) {
        continue;
      }

      if (child.status === TransactionStatus.FAILED) {
        return new Prisma.Decimal(0);
      }

      if (child.status === TransactionStatus.COMPLETED) {
        captured = captured.plus(child.amount);
      }
    }

    return Prisma.Decimal.max(hold.amount.minus(captured), 0);
  }
}
