import { Controller, Post } from "@nestjs/common";
import { PaymentService } from "./payment.service";

@Controller("payment")
export class PaymentController {
  constructor(private readonly service: PaymentService) {}
  
  @Post()
  create() { return { message: "Created Payment" }; }
}
