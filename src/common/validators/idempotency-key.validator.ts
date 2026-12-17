import { BadRequestException } from '@nestjs/common';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateIdempotencyKey(value?: string | null): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (
    typeof value !== 'string' ||
    value.trim() !== value ||
    !UUID_PATTERN.test(value)
  ) {
    throw new BadRequestException('Idempotency key must be a valid UUID');
  }

  return value.toLowerCase();
}
