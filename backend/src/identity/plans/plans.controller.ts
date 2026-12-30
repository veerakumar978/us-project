import { randomBytes } from 'node:crypto';
import { Body, Controller, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import {
  AppError,
  AttemptLimiter,
  DATABASE,
  type Database,
  Public,
  recordAudit,
  ZodPipe,
} from '../../platform/index.js';
import { hashPassword } from '../auth/passwords.js';
import { ONBOARDING_FINISHED } from '../account/account.service.js';

export const ALL_MODULES = ['connect', 'freelancing', 'learn', 'jobs', 'chat'] as const;
export type ModuleKey = (typeof ALL_MODULES)[number];

export const UNIVERSAL_PRICE_CENTS = 1000; // $10
export const MODULE_PRICE_CENTS = 300; // $3 per individual module

const MODULE_LABELS: Record<ModuleKey, string> = {
  connect: 'U Connect',
  freelancing: 'U Freelancing',
  learn: 'U Learn',
  jobs: 'Jobs',
  chat: 'U Chat',
};

const checkoutSchema = z
  .object({
    planType: z.enum(['UNIVERSAL', 'INDIVIDUAL']),
    modules: z.array(z.enum(ALL_MODULES)).max(5).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.planType === 'INDIVIDUAL' && (!data.modules || data.modules.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['modules'],
        message: 'Select at least one module.',
      });
    }
  });

type CheckoutInput = z.output<typeof checkoutSchema>;

function makePassword(): string {
  const a = randomBytes(2).toString('hex').toUpperCase();
  const b = randomBytes(2).toString('hex').toLowerCase();
  const c = randomBytes(2).toString('hex').toUpperCase();
  return `N5-${a}-${b}-${c}!`;
}

/** Public simulated commercial checkout that provisions a real account with plan-scoped access. */
@Controller('plans')
export class PlansController {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(AttemptLimiter) private readonly limiter: AttemptLimiter,
  ) {}

  @Post('checkout')
  @HttpCode(201)
  @Public()
  async checkout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(checkoutSchema)) body: CheckoutInput,
  ) {
    await this.limiter.take([{ key: ['plan-checkout', request.ip ?? ''], most: 30, minutes: 60 }]);

    const allowedModules: ModuleKey[] =
      body.planType === 'UNIVERSAL' ? [...ALL_MODULES] : [...new Set(body.modules ?? [])];
    const priceCents =
      body.planType === 'UNIVERSAL'
        ? UNIVERSAL_PRICE_CENTS
        : allowedModules.length * MODULE_PRICE_CENTS;

    const short = randomBytes(3).toString('hex');
    const prefix = body.planType === 'UNIVERSAL' ? 'universal' : 'custom';
    const email = `${prefix}.${short}@nova5.demo`;
    const password = makePassword();
    const passwordHash = await hashPassword(password);

    const displayName =
      body.planType === 'UNIVERSAL'
        ? `Universal Member (${short.toUpperCase()})`
        : `Member ${short.toUpperCase()} (${allowedModules.map((m) => MODULE_LABELS[m].replace(/^U\s+/, '')).join(' + ')})`;

    const roles = new Set<string>(['PROFESSIONAL']);
    if (allowedModules.includes('freelancing')) {
      roles.add('FREELANCER');
      roles.add('CLIENT');
    }
    if (allowedModules.includes('learn')) roles.add('LEARNER');
    if (body.planType === 'UNIVERSAL') {
      roles.add('FREELANCER');
      roles.add('CLIENT');
      roles.add('LEARNER');
    }

    const traceId = String(response.locals.traceId);

    const created = await this.database.transaction().execute(async (tx) => {
      const user = await tx
        .insertInto('identity.users')
        .values({
          email,
          status: 'ACTIVE',
          is_demo: true,
          verification_method: 'SIMULATED',
          verified_at: new Date(),
        })
        .onConflict((c) => c.column('email').doNothing())
        .returning('id')
        .executeTakeFirst();
      if (!user) {
        throw new AppError(409, 'CHECKOUT_RETRY', 'Please try generating credentials again.');
      }
      await tx
        .insertInto('identity.credential')
        .values({ user_id: user.id, password_hash: passwordHash })
        .execute();
      await tx
        .insertInto('identity.user_profile')
        .values({
          user_id: user.id,
          display_name: displayName,
          headline:
            body.planType === 'UNIVERSAL'
              ? 'Universal Access Member (All 5 Modules)'
              : `Individual Plan (${allowedModules.length} module${allowedModules.length === 1 ? '' : 's'})`,
        })
        .execute();
      for (const role of roles) {
        await tx
          .insertInto('identity.user_role')
          .values({ user_id: user.id, role_code: role, source: 'DEMO' })
          .execute();
      }
      await tx
        .insertInto('identity.user_preference')
        .values({ user_id: user.id, onboarding_step: ONBOARDING_FINISHED })
        .execute();
      await tx
        .insertInto('identity.user_plan')
        .values({
          user_id: user.id,
          plan_type: body.planType,
          allowed_modules: allowedModules,
          price_cents: priceCents,
          is_simulated: true,
        })
        .execute();
      await recordAudit(tx, {
        action: 'PLAN_CHECKOUT_SIMULATED',
        actorId: user.id,
        detail: `${body.planType}:${allowedModules.join(',')}:$${priceCents / 100}`,
        traceId,
      });
      return user.id;
    });

    return {
      userId: created,
      email,
      password,
      planType: body.planType,
      allowedModules,
      priceCents,
      priceLabel: `$${(priceCents / 100).toFixed(0)}`,
      simulated: true,
    };
  }
}
