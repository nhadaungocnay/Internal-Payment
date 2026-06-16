import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";

@Injectable()
export class PaymentService {
  constructor(private dataSource: DataSource) {}
}
