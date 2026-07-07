import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { StatusCategoryService } from '../services/status-category.service';
import {
  CreateStatusCategoryDto,
  UpdateStatusCategoryDto,
} from '../dto/status-category.dto';

@ApiTags('Workflow')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/workflows-crud/categories')
export class StatusCategoryController {
  constructor(private readonly categoryService: StatusCategoryService) {}

  @Post()
  @ApiOperation({ summary: 'Tạo mới một Phân loại Trạng thái' })
  create(@Body() createDto: CreateStatusCategoryDto, @Request() req: any) {
    return this.categoryService.create(createDto, req.user?.id);
  }

  @Get()
  @ApiOperation({ summary: 'Lấy tất cả Phân loại Trạng thái' })
  findAll() {
    return this.categoryService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết một Phân loại Trạng thái' })
  findOne(@Param('id') id: string) {
    return this.categoryService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật một Phân loại Trạng thái' })
  update(
    @Param('id') id: string,
    @Body() updateDto: UpdateStatusCategoryDto,
    @Request() req: any,
  ) {
    return this.categoryService.update(id, updateDto, req.user?.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa một Phân loại Trạng thái' })
  remove(@Param('id') id: string) {
    return this.categoryService.remove(id);
  }
}
