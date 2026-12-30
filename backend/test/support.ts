import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import type { DynamicModule, INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.js';
import { type AppConfig, loadConfig } from '../src/platform/index.js';

export interface TestServer {
  app: INestApplication;
  url: string;
  close(): Promise<void>;
}

export async function startServer(
  options: {
    change?: (module: DynamicModule) => void;
    beforeConfigure?: (app: INestApplication) => void;
    config?: Partial<AppConfig>;
  } = {},
): Promise<TestServer> {
  const config = { ...loadConfig(), ...options.config };
  const module = AppModule.forConfig(config);
  options.change?.(module);
  const app = await NestFactory.create(module, { bodyParser: false, logger: false });
  options.beforeConfigure?.(app);
  configureApp(app, config);
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { app, url: `http://127.0.0.1:${port}/api/v1`, close: () => app.close() };
}
