import { Module } from '@nestjs/common';
import { AdminService } from './admin/admin.service.js';
import { ApplicationsService } from './applications/applications.service.js';
import { AdminController } from './controllers/admin.controller.js';
import { CandidateController } from './controllers/candidate.controller.js';
import { EmployerController } from './controllers/employer.controller.js';
import { IntelligenceController } from './controllers/intelligence.controller.js';
import { JobsController } from './controllers/jobs.controller.js';
import { DnaService } from './dna/dna.service.js';
import { EmployersService } from './employers/employers.service.js';
import { PlatformIntegrationsService } from './integrations/adapters.js';
import { IntelligenceService } from './intelligence/intelligence.service.js';
import { JobsService } from './jobs/jobs.service.js';
import { MatchingService } from './matching/matching.service.js';
import { NotificationsService } from './notifications/notifications.service.js';
import { PipelineService } from './pipeline/pipeline.service.js';
import { RecruitmentOpsService } from './recruitment-ops/recruitment-ops.service.js';
import { ReverseHiringService } from './reverse-hiring/reverse-hiring.service.js';

@Module({
  controllers: [
    CandidateController,
    JobsController,
    IntelligenceController,
    EmployerController,
    AdminController,
  ],
  providers: [
    NotificationsService,
    PlatformIntegrationsService,
    DnaService,
    EmployersService,
    JobsService,
    MatchingService,
    ApplicationsService,
    PipelineService,
    ReverseHiringService,
    RecruitmentOpsService,
    IntelligenceService,
    AdminService,
  ],
  exports: [NotificationsService],
})
export class CareerModule {}
