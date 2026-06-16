import { Controller, Get, Param } from "@nestjs/common";
import { ExpenseService } from "./expense.service";

@Controller("expense")
export class ExpenseController {
  constructor(private readonly service: ExpenseService) {}

  @Get(":entity")
  findAll(@Param("entity") entity: string) {
    return this.service.findAll(entity);
  }
}
