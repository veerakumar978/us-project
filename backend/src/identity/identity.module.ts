import { Module } from '@nestjs/common';
import { SessionActorResolver } from './access/session-actor.js';
import { AccountService } from './account/account.service.js';
import { MeController } from './account/me.controller.js';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import { DemoVerification } from './auth/verification.js';

/** One identity for the whole platform: accounts, sign-in, profiles, roles and permissions. */
@Module({
  controllers: [AuthController, MeController],
  providers: [SessionActorResolver, AccountService, AuthService, DemoVerification],
  exports: [SessionActorResolver],
})
export class IdentityModule {}
