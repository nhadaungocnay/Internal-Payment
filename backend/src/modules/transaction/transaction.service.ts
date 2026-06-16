import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";

@Injectable()
export class TransactionService {
  constructor(private dataSource: DataSource) {}
  
  async findAll(entityName: string) {
    return this.dataSource.getRepository(entityName).find();
  }
}
