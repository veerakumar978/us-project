import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/index.js';
import { CommunityController } from './community.controller.js';
import { CommunityService } from './community.service.js';
import { NetworkController } from './network.controller.js';
import { NetworkService } from './network.service.js';
import { PostsController } from './posts.controller.js';
import { PostsService } from './posts.service.js';
import { ShowcaseController } from './showcase.controller.js';
import { ShowcaseService } from './showcase.service.js';

/** U Connect social networking module: reuses shared IdentityModule without duplicating users. */
@Module({
  imports: [IdentityModule],
  controllers: [PostsController, NetworkController, ShowcaseController, CommunityController],
  providers: [PostsService, NetworkService, ShowcaseService, CommunityService],
})
export class ConnectModule {}
