import { Controller, Get, Param } from "@nestjs/common";
import { ProductService } from "./product.service";

@Controller("product")
export class ProductController {
  constructor(private readonly service: ProductService) {}

  @Get(":entity")
  findAll(@Param("entity") entity: string) {
    return this.service.findAll(entity);
  }
}
