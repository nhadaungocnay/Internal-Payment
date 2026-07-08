import { NestFactory } from '@nestjs/core';
import { AppModule } from './src/app.module';
import { RequestService } from './src/modules/request/services/request.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const requestService = app.get(RequestService);

  try {
    const payload = {
      TransactionTypeID: 'ff000000-0000-0000-0000-000000000001',
      Title: '123',
      DepartmentID: 'd0000000-0000-0000-0000-000000000001',
      BudgetPeriodID: 'd0000000-0000-0000-0000-000000000001', // might be wrong ID but we just want to see uuid error
      ApprovalTreeID: 'ffee0000-0000-0000-0000-000000000001',
      Details: [
        { ProductID: 'f0000000-0000-0000-0000-000000000002', Price: 1000, Quantity: 12, Description: '1', Amount: 12000 }
      ],
    };
    
    // Simulate what the frontend sends if something is empty string
    // Like maybe CostApprovalTreeID? No that's not in payload
    // Let's just run it first.
    await requestService.create(payload, '00000000-0000-0000-0000-000000000002');
    console.log("SUCCESS!");
  } catch (err) {
    console.error("ERROR CAUGHT:");
    console.error(err);
  }
  
  await app.close();
}
bootstrap();
