import { Module } from '@nestjs/common';
import { AcademyService } from './academy/academy.service.js';
import { LearnAdminService } from './admin/learn-admin.service.js';
import { AssessService } from './assess/assess.service.js';
import { CareerBridgeService } from './bridge/career-bridge.service.js';
import { CertifyService } from './certify/certify.service.js';
import { CommunityService } from './community/community.service.js';
import { LearnEcosystemController } from './controllers/learn-ecosystem.controller.js';
import { LearnController } from './controllers/learn.controller.js';
import { CreatorService } from './creator/creator.service.js';
import { LearnIntegrationsService } from './integrations/adapters.js';
import { LabService } from './lab/lab.service.js';
import { LiveService } from './live/live.service.js';
import { MentorService } from './mentor/mentor.service.js';
import { OrganisationService } from './organisation/organisation.service.js';
import { PathsService } from './paths/paths.service.js';
import { ProjectsService } from './projects/projects.service.js';
import { RevisionService } from './revision/revision.service.js';

@Module({
  controllers: [LearnController, LearnEcosystemController],
  providers: [
    AcademyService,
    CreatorService,
    LearnAdminService,
    LearnIntegrationsService,
    CertifyService,
    PathsService,
    ProjectsService,
    AssessService,
    RevisionService,
    MentorService,
    OrganisationService,
    CareerBridgeService,
    LabService,
    LiveService,
    CommunityService,
  ],
})
export class LearnModule {}
