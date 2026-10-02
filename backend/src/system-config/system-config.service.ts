import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SystemConfig } from '../entities/core/SystemConfig.entity';

@Injectable()
export class SystemConfigService {
  constructor(
    @InjectRepository(SystemConfig)
    private configRepository: Repository<SystemConfig>,
    private readonly eventEmitter: EventEmitter2,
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

    const saved = await this.configRepository.save(config);
    this.eventEmitter.emit('system-config.updated', { key, value });
    return saved;
  }

  async remove(key: string) {
    const res = await this.configRepository.delete({ ConfigKey: key });
    this.eventEmitter.emit('system-config.updated', { key });
    return res;
  }
}
