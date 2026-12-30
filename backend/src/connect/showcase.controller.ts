import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { actorOf, RequirePermission, ZodPipe } from '../platform/index.js';
import { ShowcaseService } from './showcase.service.js';
import { optionalHttpsUrl, uuidSchema } from './validation.js';

const createProofSchema = z.strictObject({
  skillId: z.number().int().positive().nullable().optional(),
  skillName: z.string().trim().min(1, 'Enter a skill name.').max(80),
  description: z.string().trim().min(1, 'Describe how you applied this skill.').max(1000),
  projectTitle: z.string().trim().max(120).nullable().optional(),
  projectUrl: optionalHttpsUrl,
  githubUrl: optionalHttpsUrl,
  portfolioUrl: optionalHttpsUrl,
  demoVideoUrl: optionalHttpsUrl,
});

const updateProofSchema = createProofSchema.partial();

const createProjectSchema = z.strictObject({
  title: z.string().trim().min(2, 'Enter a project title.').max(120),
  description: z.string().trim().min(1, 'Describe what you are building.').max(1500),
  category: z.string().trim().min(2).max(60),
  status: z.enum(['IDEA', 'BUILDING', 'LAUNCHED', 'PAUSED']).default('BUILDING'),
  externalUrl: optionalHttpsUrl,
  coverTheme: z.enum(['teal', 'navy', 'sky', 'emerald', 'indigo']).optional(),
});

const updateProjectSchema = createProjectSchema.partial();

@Controller('connect')
export class ShowcaseController {
  constructor(@Inject(ShowcaseService) private readonly showcase: ShowcaseService) {}

  @Get('users/:userId/skill-proofs')
  @RequirePermission('CONNECT_USE')
  listProofs(@Param('userId', new ZodPipe(uuidSchema)) userId: string) {
    return this.showcase.listSkillProofs(userId);
  }

  @Post('skill-proofs')
  @RequirePermission('CONNECT_POST_WRITE')
  createProof(
    @Req() request: Request,
    @Body(new ZodPipe(createProofSchema)) body: z.infer<typeof createProofSchema>,
  ) {
    return this.showcase.createSkillProof(actorOf(request)!.userId, body);
  }

  @Patch('skill-proofs/:id')
  @RequirePermission('CONNECT_POST_WRITE')
  updateProof(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(updateProofSchema)) body: z.infer<typeof updateProofSchema>,
  ) {
    return this.showcase.updateSkillProof(actorOf(request)!.userId, id, body);
  }

  @Delete('skill-proofs/:id')
  @HttpCode(204)
  @RequirePermission('CONNECT_POST_WRITE')
  async deleteProof(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    await this.showcase.deleteSkillProof(actorOf(request)!.userId, id);
  }

  @Get('users/:userId/projects')
  @RequirePermission('CONNECT_USE')
  listProjects(@Param('userId', new ZodPipe(uuidSchema)) userId: string) {
    return this.showcase.listProjects(userId);
  }

  @Get('projects/:id')
  @RequirePermission('CONNECT_USE')
  getProject(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.showcase.getProject(actorOf(request)!.userId, id);
  }

  @Post('projects')
  @RequirePermission('CONNECT_POST_WRITE')
  createProject(
    @Req() request: Request,
    @Body(new ZodPipe(createProjectSchema)) body: z.infer<typeof createProjectSchema>,
  ) {
    return this.showcase.createProject(actorOf(request)!.userId, body);
  }

  @Patch('projects/:id')
  @RequirePermission('CONNECT_POST_WRITE')
  updateProject(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(updateProjectSchema)) body: z.infer<typeof updateProjectSchema>,
  ) {
    return this.showcase.updateProject(actorOf(request)!.userId, id, body);
  }

  @Delete('projects/:id')
  @HttpCode(204)
  @RequirePermission('CONNECT_POST_WRITE')
  async deleteProject(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    await this.showcase.deleteProject(actorOf(request)!.userId, id);
  }
}
