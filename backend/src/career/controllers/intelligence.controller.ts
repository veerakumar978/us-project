import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { actorOf, RequirePermission, ZodPipe } from '../../platform/index.js';
import type { Permission } from '../../identity/index.js';
import { assertUuid, optionalText } from '../common/validation.js';
import { IntelligenceService } from '../intelligence/intelligence.service.js';

const roadmapSchema = z.strictObject({
  roleBlueprintId: z.guid(),
  horizonMonths: z.int().min(1).max(120).optional(),
  notes: optionalText(1000).optional(),
});

const stepStatusSchema = z.strictObject({
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED']),
});

const trackResourceSchema = z.strictObject({
  status: z.enum(['SUGGESTED', 'SAVED', 'IN_PROGRESS', 'COMPLETED', 'DISMISSED']),
});

const practiceSchema = z.strictObject({
  saved: z.boolean().optional(),
  selfRating: z.int().min(1).max(5).nullable().optional(),
  responseNotes: optionalText(3000).optional(),
  practiced: z.boolean().optional(),
});

const compareSchema = z.strictObject({
  roleBlueprintIds: z.array(z.guid()).min(1).max(4),
});

const saveScenarioSchema = z.strictObject({
  title: z.string().trim().min(3).max(140),
  notes: optionalText(1000).optional(),
  roleBlueprintIds: z.array(z.guid()).min(1).max(4),
});

@Controller('career')
export class IntelligenceController {
  constructor(@Inject(IntelligenceService) private readonly intelligence: IntelligenceService) {}

  @Get('role-blueprints')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  roleBlueprints() {
    return this.intelligence.listRoleBlueprints();
  }

  @Get('me/skill-gaps')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  skillGaps(
    @Req() req: Request,
    @Query('roleBlueprintId') roleBlueprintId?: string,
    @Query('jobId') jobId?: string,
  ) {
    return this.intelligence.analyzeSkillGap(actorOf(req)!.userId, {
      roleBlueprintId: roleBlueprintId ? assertUuid(roleBlueprintId) : undefined,
      jobId: jobId ? assertUuid(jobId) : undefined,
    });
  }

  @Patch('me/learning-resources/:resourceId')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  trackResource(
    @Req() req: Request,
    @Param('resourceId') resourceId: string,
    @Body(new ZodPipe(trackResourceSchema)) body: z.output<typeof trackResourceSchema>,
  ) {
    return this.intelligence.trackLearningResource(
      actorOf(req)!.userId,
      assertUuid(resourceId),
      body.status,
    );
  }

  @Get('me/roadmaps')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  listRoadmaps(@Req() req: Request) {
    return this.intelligence.listRoadmaps(actorOf(req)!.userId);
  }

  @Post('me/roadmaps')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  createRoadmap(
    @Req() req: Request,
    @Body(new ZodPipe(roadmapSchema)) body: z.output<typeof roadmapSchema>,
  ) {
    return this.intelligence.generateRoadmap(actorOf(req)!.userId, body);
  }

  @Patch('me/roadmaps/:roadmapId/steps/:stepId')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  updateStep(
    @Req() req: Request,
    @Param('roadmapId') roadmapId: string,
    @Param('stepId') stepId: string,
    @Body(new ZodPipe(stepStatusSchema)) body: z.output<typeof stepStatusSchema>,
  ) {
    return this.intelligence.updateRoadmapStep(
      actorOf(req)!.userId,
      assertUuid(roadmapId),
      assertUuid(stepId),
      body.status,
    );
  }

  @Delete('me/roadmaps/:roadmapId')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  deleteRoadmap(@Req() req: Request, @Param('roadmapId') roadmapId: string) {
    return this.intelligence.deleteRoadmap(actorOf(req)!.userId, assertUuid(roadmapId));
  }

  @Get('interview-arena/questions')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  listQuestions(
    @Req() req: Request,
    @Query('category') category?: string,
    @Query('roleBlueprintId') roleBlueprintId?: string,
    @Query('savedOnly') savedOnly?: string,
  ) {
    return this.intelligence.listInterviewQuestions(actorOf(req)!.userId, {
      category,
      roleBlueprintId: roleBlueprintId ? assertUuid(roleBlueprintId) : undefined,
      savedOnly: savedOnly === 'true',
    });
  }

  @Post('interview-arena/questions/:id/practice')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  practice(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(practiceSchema)) body: z.output<typeof practiceSchema>,
  ) {
    return this.intelligence.savePracticeEntry(actorOf(req)!.userId, assertUuid(id), body);
  }

  @Post('scenarios/compare')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  compare(
    @Req() req: Request,
    @Body(new ZodPipe(compareSchema)) body: z.output<typeof compareSchema>,
  ) {
    return this.intelligence.compareScenarios(actorOf(req)!.userId, body.roleBlueprintIds);
  }

  @Get('me/scenarios')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  listScenarios(@Req() req: Request) {
    return this.intelligence.listSavedScenarios(actorOf(req)!.userId);
  }

  @Post('me/scenarios')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  saveScenario(
    @Req() req: Request,
    @Body(new ZodPipe(saveScenarioSchema)) body: z.output<typeof saveScenarioSchema>,
  ) {
    return this.intelligence.saveScenario(actorOf(req)!.userId, body);
  }
}
