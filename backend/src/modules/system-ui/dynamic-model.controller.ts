import { Controller, Get, Post, Put, Delete, Param, Body, HttpException, HttpStatus } from '@nestjs/common';
import { EntityManager } from 'typeorm';

@Controller('api/data')
export class DynamicModelController {
  constructor(private readonly entityManager: EntityManager) {}

  private getEntityClass(modelName: string) {
    const metadata = this.entityManager.connection.entityMetadatas.find(
      (m) => m.name.toLowerCase() === modelName.toLowerCase() || m.tableName.toLowerCase() === modelName.toLowerCase()
    );
    if (!metadata) {
      throw new HttpException(`Model ${modelName} not found`, HttpStatus.NOT_FOUND);
    }
    return metadata.target;
  }

  @Get(':modelName')
  async findAll(@Param('modelName') modelName: string) {
    const entityClass = this.getEntityClass(modelName);
    return await this.entityManager.find(entityClass);
  }

  @Get(':modelName/:id')
  async findOne(@Param('modelName') modelName: string, @Param('id') id: string) {
    const entityClass = this.getEntityClass(modelName);
    // Assuming 'id' or 'configKey' or similar is the primary key. We will use generic find by object
    const metadata = this.entityManager.connection.getMetadata(entityClass);
    const primaryColumn = metadata.primaryColumns[0].propertyName;
    
    const result = await this.entityManager.findOne(entityClass, { where: { [primaryColumn]: id } });
    if (!result) throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
    return result;
  }

  @Post(':modelName')
  async create(@Param('modelName') modelName: string, @Body() body: any) {
    const entityClass = this.getEntityClass(modelName);
    const newRecord = this.entityManager.create(entityClass, body);
    return await this.entityManager.save(entityClass, newRecord);
  }

  @Put(':modelName/:id')
  async update(@Param('modelName') modelName: string, @Param('id') id: string, @Body() body: any) {
    const entityClass = this.getEntityClass(modelName);
    const metadata = this.entityManager.connection.getMetadata(entityClass);
    const primaryColumn = metadata.primaryColumns[0].propertyName;
    
    const existingRecord = await this.entityManager.findOne(entityClass, { where: { [primaryColumn]: id } });
    if (!existingRecord) throw new HttpException('Not Found', HttpStatus.NOT_FOUND);

    const updatedRecord = this.entityManager.merge(entityClass, existingRecord, body);
    return await this.entityManager.save(entityClass, updatedRecord);
  }

  @Delete(':modelName/:id')
  async remove(@Param('modelName') modelName: string, @Param('id') id: string) {
    const entityClass = this.getEntityClass(modelName);
    const metadata = this.entityManager.connection.getMetadata(entityClass);
    const primaryColumn = metadata.primaryColumns[0].propertyName;
    
    await this.entityManager.delete(entityClass, { [primaryColumn]: id });
    return { success: true };
  }
}
