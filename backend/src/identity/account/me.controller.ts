import { Controller, Get, Inject, Req } from '@nestjs/common';
import type { Request } from 'express';
import { actorOf, SignedIn } from '../../platform/index.js';
import { AccountService } from './account.service.js';

/** The signed-in person's own account. No address here contains a user ID that could be altered. */
@Controller('me')
export class MeController {
  constructor(@Inject(AccountService) private readonly accounts: AccountService) {}

  @Get()
  @SignedIn()
  me(@Req() request: Request) {
    return this.accounts.summary(actorOf(request)!.userId);
  }
}
