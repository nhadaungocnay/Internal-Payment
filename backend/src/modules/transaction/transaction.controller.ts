import { Controller, Get, Param } from "@nestjs/common";
import { TransactionService } from "./transaction.service";

@Controller("transaction")
export class TransactionController {
  constructor(private readonly service: TransactionService) {}

  @Get(":entity")
  findAll(@Param("entity") entity: string) {
    return this.service.findAll(entity);
  }
}
