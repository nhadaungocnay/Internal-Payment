// [DEBT]: CLI script console retained for ts-node direct run
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { TestDataService } from './system-config/test-data.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const testDataService = app.get(TestDataService);
  await testDataService.importTestData();
  console.log('Seed completed!');
  await app.close();
}
bootstrap();
