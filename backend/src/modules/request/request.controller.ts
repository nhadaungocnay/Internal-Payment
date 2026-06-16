import { Controller, Post } from "@nestjs/common";
import { RequestService } from "./request.service";

@Controller("request")
export class RequestController {
  constructor(private readonly service: RequestService) {}
  
  @Post()
  create() { return { message: "Created Request" }; }
}
