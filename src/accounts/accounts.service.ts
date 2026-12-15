import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AccountModel } from './models/account.model.js';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: number): Promise<AccountModel[]> {
    return this.prisma.account.findMany({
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
  }
}
