import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { ProductCategory } from '../../entities/master-data/ProductCategory.entity';
import { ProductSubCategory } from '../../entities/master-data/ProductSubCategory.entity';
import { Product } from '../../entities/master-data/Product.entity';
import { Unit } from '../../entities/master-data/Unit.entity';
import { ProductUnit } from '../../entities/master-data/ProductUnit.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductCategory,
      ProductSubCategory,
      Product,
      Unit,
      ProductUnit,
    ]),
  ],
  controllers: [ProductController],
  providers: [ProductService],
})
export class ProductModule {}
