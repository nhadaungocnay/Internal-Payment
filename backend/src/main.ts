import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Enable CORS cho Frontend gọi API
  app.enableCors();
  
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Thanh Toán Nội Bộ Backend is running on: http://localhost:${port}`);
  console.log(`Database Mode: ${process.env.NODE_ENV === 'production' ? 'MSSQL' : 'SQLite'}`);
}
bootstrap();
