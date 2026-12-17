import { Prisma } from '../../generated/prisma/client.js';
import { BadRequestException } from '@nestjs/common';

const AMOUNT_PATTERN = /^\d{1,16}(\.\d{1,2})?$/;

export function parseAmount(value: string): Prisma.Decimal {
  if (
    typeof value !== 'string' ||
    value.trim() !== value ||
    !AMOUNT_PATTERN.test(value)
  ) {
    throw new BadRequestException(
      'Amount must contain up to 16 integer digits and 2 decimal places!',
    );
  }

  const amount = new Prisma.Decimal(value);

  if (!amount.isFinite() || amount.lessThanOrEqualTo(0)) {
    throw new BadRequestException('Amount must be > 0!');
  }

  return amount;
}
