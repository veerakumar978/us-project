import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/index.js';
import { FreelanceController } from './freelance.controller.js';
import { FreelanceMarketplaceService } from './marketplace.service.js';
import { FreelanceWorkService } from './work.service.js';

/** U Freelancing marketplace module: reuses IdentityModule without duplicating user accounts. */
@Module({
  imports: [IdentityModule],
  controllers: [FreelanceController],
  providers: [FreelanceMarketplaceService, FreelanceWorkService],
})
export class FreelanceModule {}
