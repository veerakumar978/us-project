import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Patch,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { z } from 'zod';
import { actorOf, RequirePermission, SignedIn, ZodPipe } from '../../platform/index.js';
import type { Permission } from '../access/roles.js';
import { ProfileService } from '../profile/profile.service.js';
import { profileChange, type ProfileChange } from '../profile/requests.js';
import { AccountService } from './account.service.js';
import { onboardingProgress, roleChoice, workspaceChoice } from './requests.js';

const traceOf = (response: Response) => String(response.locals.traceId);

/** The signed-in person's own account. No address here contains a user ID that could be altered. */
@Controller('me')
export class MeController {
  constructor(
    @Inject(AccountService) private readonly accounts: AccountService,
    @Inject(ProfileService) private readonly profiles: ProfileService,
  ) {}

  @Get()
  @SignedIn()
  me(@Req() request: Request) {
    return this.accounts.summary(actorOf(request)!.userId);
  }

  @Get('profile')
  @RequirePermission('PROFILE_EDIT_OWN' satisfies Permission)
  profile(@Req() request: Request) {
    return this.profiles.own(actorOf(request)!.userId);
  }

  @Patch('profile')
  @RequirePermission('PROFILE_EDIT_OWN' satisfies Permission)
  changeProfile(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(profileChange)) body: ProfileChange,
  ) {
    return this.profiles.change(actorOf(request)!.userId, body, traceOf(response));
  }

  @Put('onboarding')
  @RequirePermission('PROFILE_EDIT_OWN' satisfies Permission)
  onboarding(
    @Req() request: Request,
    @Body(new ZodPipe(onboardingProgress)) body: z.output<typeof onboardingProgress>,
  ) {
    return this.accounts.completeStep(actorOf(request)!.userId, body.completedStep);
  }

  @Post('roles')
  @HttpCode(200)
  @RequirePermission('ROLE_ADD_SELF' satisfies Permission)
  addRole(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(roleChoice)) body: z.output<typeof roleChoice>,
  ) {
    return this.accounts.addRole(actorOf(request)!.userId, body.role, traceOf(response));
  }

  @Put('workspace')
  @SignedIn()
  workspace(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(workspaceChoice)) body: z.output<typeof workspaceChoice>,
  ) {
    return this.accounts.openWorkspace(actorOf(request)!, body.workspace, traceOf(response));
  }
}
