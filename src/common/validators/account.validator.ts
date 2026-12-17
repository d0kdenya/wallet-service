import { BadRequestException } from '@nestjs/common';

const MAX_ACCOUNT_ID = 2_147_483_647;

export function validateAccountId(accountId: number): void {
  if (
    !Number.isInteger(accountId) ||
    accountId <= 0 ||
    accountId > MAX_ACCOUNT_ID
  ) {
    throw new BadRequestException(
      'Account ID must be a positive 32-bit integer!',
    );
  }
}
