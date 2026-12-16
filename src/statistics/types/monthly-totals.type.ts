import { Prisma } from '../../generated/prisma/client.js';

export interface MonthlyTotals {
  month: string;
  currency: string;
  income: Prisma.Decimal;
  expense: Prisma.Decimal;
  count: number;
}
