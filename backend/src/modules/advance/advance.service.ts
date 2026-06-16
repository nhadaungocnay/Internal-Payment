import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";

@Injectable()
export class AdvanceService {
  constructor(private dataSource: DataSource) {}
}
