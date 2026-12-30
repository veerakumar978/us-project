import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { z } from 'zod';
import {
  type Actor,
  actorOf,
  APP_CONFIG,
  type AppConfig,
  AppError,
  CSRF,
  type Csrf,
  Public,
  SignedIn,
  ZodPipe,
} from '../../platform/index.js';
import { SessionActorResolver } from '../access/session-actor.js';
import { AccountService } from '../account/account.service.js';
import { AuthService } from './auth.service.js';
import { registration, type Registration, signIn, type SignIn, verification } from './requests.js';

const traceOf = (response: Response) => String(response.locals.traceId);

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(AccountService) private readonly accounts: AccountService,
    @Inject(SessionActorResolver) private readonly actors: SessionActorResolver,
    @Inject(CSRF) private readonly csrf: Csrf,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Tells the page who is signed in, if anyone, and gives it the token needed to make changes. */
  @Get('session')
  @Public()
  async session(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const actor = await this.actors.resolve(request);
    return {
      csrfToken: this.csrf.generateCsrfToken(request, response),
      demoMode: this.config.DEMO_MODE,
      user: actor ? await this.accounts.summary(actor.userId) : null,
    };
  }

  @Post('register')
  @Public()
  async register(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(registration)) body: Registration,
  ) {
    const { userId, code } = await this.auth.register(request, body, traceOf(response));
    return { user: await this.accounts.summary(userId), verification: code };
  }

  @Post('login')
  @HttpCode(200)
  @Public()
  async login(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(signIn)) body: SignIn,
  ) {
    const userId = await this.auth.signIn(request, body, traceOf(response));
    return { user: await this.accounts.summary(userId) };
  }

  @Post('logout')
  @HttpCode(204)
  @SignedIn()
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.signOut(request, actorOf(request)!.userId, traceOf(response));
    response.clearCookie('__Host-sid', { path: '/', secure: true });
  }

  @Post('verify')
  @HttpCode(200)
  @SignedIn()
  async verify(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(verification)) body: z.output<typeof verification>,
  ) {
    const { userId } = pendingActor(request);
    await this.auth.verify(request, userId, body.code, traceOf(response));
    return { user: await this.accounts.summary(userId) };
  }

  @Post('verification-code')
  @HttpCode(200)
  @SignedIn()
  async newCode(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const { userId } = pendingActor(request);
    return { verification: await this.auth.newCode(userId, traceOf(response)) };
  }
}

function pendingActor(request: Request): Actor {
  const actor = actorOf(request)!;
  if (actor.status === 'PENDING_VERIFICATION') return actor;
  throw new AppError(409, 'ALREADY_VERIFIED', 'This account is already verified.');
}
