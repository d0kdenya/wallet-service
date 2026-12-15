import { Field, Int, ObjectType } from '@nestjs/graphql';
import { AccountModel } from '../../accounts/models/account.model.js';

@ObjectType('User')
export class UserModel {
  @Field(() => Int)
  id!: number;

  @Field(() => String)
  name!: string;

  @Field(() => [AccountModel])
  accounts?: AccountModel[];
}
