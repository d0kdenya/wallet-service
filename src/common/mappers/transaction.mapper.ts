import { TransactionModel } from '../../accounts/models/transaction.model.js';
import { Transaction } from '../../generated/prisma/client.js';

export function toTransactionModel(transaction: Transaction): TransactionModel {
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
