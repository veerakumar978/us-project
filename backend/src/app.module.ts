import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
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
      imports: [PlatformModule.forConfig(config), FallbackModule],
      providers: [
        { provide: APP_FILTER, useClass: ErrorFilter },
        { provide: APP_GUARD, useClass: AccessGuard },
        // No sign-in exists yet, so nobody can be recognised.
        { provide: ACTOR_RESOLVER, useValue: { resolve: async () => null } },
      ],
    };
  }
}
