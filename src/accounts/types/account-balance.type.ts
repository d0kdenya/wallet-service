import { Prisma } from '../../generated/prisma/client.js';

export interface AccountBalance {
  accountId: number;
  balance: Prisma.Decimal;
  available: Prisma.Decimal;
}
