import { Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { TestDataService } from './test-data.service';

@ApiTags('SystemConfig')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('v1/system-config/test-data')
export class TestDataController {
  constructor(private readonly testDataService: TestDataService) {}

  @Post('import')
  @ApiOperation({ summary: 'Nạp bộ dữ liệu danh mục mẫu để test' })
  importTestData() {
    return this.testDataService.importTestData();
  }

  @Post('clear')
  @ApiOperation({ summary: 'Xóa sạch toàn bộ dữ liệu phát sinh' })
  clearTestData() {
    return this.testDataService.clearTestData();
  }
}
