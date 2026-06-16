import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";

@Injectable()
export class RequestService {
  constructor(private dataSource: DataSource) {}
}
