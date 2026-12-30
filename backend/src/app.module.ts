import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConnectModule } from './connect/index.js';
import { FreelanceModule } from './freelance/index.js';
import { IdentityModule, SessionActorResolver } from './identity/index.js';
import {
  AccessGuard,
  ACTOR_RESOLVER,
  type AppConfig,
  ErrorFilter,
  FallbackModule,
  PlatformModule,
} from './platform/index.js';

@Module({})
export class AppModule {
  static forConfig(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        PlatformModule.forConfig(config),
        IdentityModule,
        ConnectModule,
        FreelanceModule,
        FallbackModule,
      ],
      providers: [
        { provide: APP_FILTER, useClass: ErrorFilter },
        { provide: APP_GUARD, useClass: AccessGuard },
        { provide: ACTOR_RESOLVER, useExisting: SessionActorResolver },
      ],
    };
  }
}
