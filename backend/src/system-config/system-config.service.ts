import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SystemConfig } from '../entities/core/SystemConfig.entity';

@Injectable()
export class SystemConfigService {
  constructor(
    @InjectRepository(SystemConfig)
    private configRepository: Repository<SystemConfig>,
  ) {}

  findAll() {
    return this.configRepository.find();
  }

  findOne(key: string) {
    return this.configRepository.findOne({ where: { ConfigKey: key } });
  }

  async createOrUpdate(
    key: string,
    value: string,
    type: string,
    description?: string,
  ) {
    let config = await this.findOne(key);
    if (!config) {
      config = new SystemConfig();
      config.ConfigKey = key;
    }
    config.ConfigValue = value;
    config.DataType = type;
    if (description) config.Description = description;

    return this.configRepository.save(config);
  }

  remove(key: string) {
    return this.configRepository.delete({ ConfigKey: key });
  }
}
