import { Prisma } from '../../generated/prisma/client.js';

export interface WalletOperation {
  accountFromId: number | null;
  accountToId: number | null;
  amount: Prisma.Decimal;
  idempotencyKey: string | null;
}
