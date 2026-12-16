import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { UserModel } from './models/user.model.js';
import { AccountsService } from '../accounts/accounts.service.js';
import { UsersService } from './users.service.js';
import { AccountModel } from '../accounts/models/account.model.js';
import { StatisticsService } from '../statistics/statistics.service.js';
import { MonthlyStatModel } from '../statistics/models/monthly-stat.model.js';

@Resolver(() => UserModel)
export class UsersResolver {
  constructor(
    private readonly usersService: UsersService,
    private readonly accountsService: AccountsService,
    private readonly statisticsService: StatisticsService,
  ) {}

  @Query(() => UserModel, {
    name: 'user',
    nullable: true,
  })
  async user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<UserModel | null> {
    return this.usersService.findByName(name);
  }

  @ResolveField(() => [AccountModel])
  async accounts(@Parent() user: UserModel): Promise<AccountModel[]> {
    return this.accountsService.findByUserId(user.id);
  }

  @ResolveField(() => [MonthlyStatModel])
  async monthlyStats(@Parent() user: UserModel): Promise<MonthlyStatModel[]> {
    return this.statisticsService.findMonthlyStatsByUserId(user.id);
  }
}
