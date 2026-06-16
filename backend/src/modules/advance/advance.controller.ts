import { Controller, Post } from "@nestjs/common";
import { AdvanceService } from "./advance.service";

@Controller("advance")
export class AdvanceController {
  constructor(private readonly service: AdvanceService) {}
  
  @Post()
  create() { return { message: "Created Advance" }; }
}
