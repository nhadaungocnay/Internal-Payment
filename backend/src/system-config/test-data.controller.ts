import { Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TestDataService } from './test-data.service';

@ApiTags('SystemConfig')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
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
