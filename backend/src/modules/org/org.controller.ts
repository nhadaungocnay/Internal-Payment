import { Controller, Get, Param } from "@nestjs/common";
import { OrgService } from "./org.service";

@Controller("org")
export class OrgController {
  constructor(private readonly service: OrgService) {}

  @Get(":entity")
  findAll(@Param("entity") entity: string) {
    return this.service.findAll(entity);
  }
}
