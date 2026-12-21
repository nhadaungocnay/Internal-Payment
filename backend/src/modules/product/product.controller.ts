import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ProductService } from './product.service';
import { CreateProductCategoryDto } from './dto/create-product-category.dto';
import { UpdateProductCategoryDto } from './dto/update-product-category.dto';
import { CreateProductSubCategoryDto } from './dto/create-product-sub-category.dto';
import { UpdateProductSubCategoryDto } from './dto/update-product-sub-category.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import { CreateProductUnitDto } from './dto/create-product-unit.dto';
import { UpdateProductUnitDto } from './dto/update-product-unit.dto';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Product')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller(['v1/product', 'product'])
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post('categories')
  createCategory(@Body() dto: CreateProductCategoryDto) {
    return this.productService.createCategory(dto);
  }
  @Get('categories')
  findAllCategories(@Query() query: any) {
    return this.productService.findAllCategories(query);
  }
  @Patch('categories/:id')
  updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateProductCategoryDto,
  ) {
    return this.productService.updateCategory(id, dto);
  }
  @Delete('categories/:id')
  deleteCategory(@Param('id') id: string) {
    return this.productService.deleteCategory(id);
  }
  @Post('categories/bulk-delete')
  bulkDeleteCategories(@Body() body: { ids: string[] }) {
    return this.productService.bulkDeleteCategories(body.ids);
  }

  @Post('subcategories')
  createSubCategory(@Body() dto: CreateProductSubCategoryDto) {
    return this.productService.createSubCategory(dto);
  }
  @Get('subcategories')
  findAllSubCategories(@Query() query: any) {
    return this.productService.findAllSubCategories(query);
  }
  @Patch('subcategories/:id')
  updateSubCategory(
    @Param('id') id: string,
    @Body() dto: UpdateProductSubCategoryDto,
  ) {
    return this.productService.updateSubCategory(id, dto);
  }
  @Delete('subcategories/:id')
  deleteSubCategory(@Param('id') id: string) {
    return this.productService.deleteSubCategory(id);
  }
  @Post('subcategories/bulk-delete')
  bulkDeleteSubCategories(@Body() body: { ids: string[] }) {
    return this.productService.bulkDeleteSubCategories(body.ids);
  }

  @Post('items')
  createProduct(@Body() dto: CreateProductDto) {
    return this.productService.createProduct(dto);
  }
  @Get('items')
  findAllProducts(@Query() query: any) {
    return this.productService.findAllProducts(query);
  }
  @Patch('items/:id')
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productService.updateProduct(id, dto);
  }
  @Delete('items/:id')
  deleteProduct(@Param('id') id: string) {
    return this.productService.deleteProduct(id);
  }
  @Post('items/bulk-delete')
  bulkDeleteProducts(@Body() body: { ids: string[] }) {
    return this.productService.bulkDeleteProducts(body.ids);
  }

  @Post('units')
  createUnit(@Body() dto: CreateUnitDto) {
    return this.productService.createUnit(dto);
  }
  @Get('units')
  findAllUnits(@Query() query: any) {
    return this.productService.findAllUnits(query);
  }
  @Patch('units/:id')
  updateUnit(@Param('id') id: string, @Body() dto: UpdateUnitDto) {
    return this.productService.updateUnit(id, dto);
  }
  @Delete('units/:id')
  deleteUnit(@Param('id') id: string) {
    return this.productService.deleteUnit(id);
  }
  @Post('units/bulk-delete')
  bulkDeleteUnits(@Body() body: { ids: string[] }) {
    return this.productService.bulkDeleteUnits(body.ids);
  }

  @Post('product-units')
  createProductUnit(@Body() dto: CreateProductUnitDto) {
    return this.productService.createProductUnit(dto);
  }
  @Get('product-units')
  findAllProductUnits(@Query() query: any) {
    return this.productService.findAllProductUnits(query);
  }
  @Patch('product-units/:id')
  updateProductUnit(
    @Param('id') id: string,
    @Body() dto: UpdateProductUnitDto,
  ) {
    return this.productService.updateProductUnit(id, dto);
  }
  @Delete('product-units/:id')
  deleteProductUnit(@Param('id') id: string) {
    return this.productService.deleteProductUnit(id);
  }
  @Post('product-units/bulk-delete')
  bulkDeleteProductUnits(@Body() body: { ids: string[] }) {
    return this.productService.bulkDeleteProductUnits(body.ids);
  }
}
