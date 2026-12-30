import 'reflect-metadata';
import { ConsoleLogger, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.js';
import { loadConfig } from './platform/index.js';

const config = loadConfig();
const app = await NestFactory.create(AppModule.forConfig(config), {
  bodyParser: false,
  logger: new ConsoleLogger({ json: config.APP_ENV === 'production' }),
});
configureApp(app, config);
await app.listen(config.PORT, config.HOST);
new Logger('Server').log(`Ready on port ${config.PORT} (${config.APP_ENV})`);
