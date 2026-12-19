import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SearchService } from '../services/search.service';

@ApiTags('Unified Search')
@UseGuards(JwtAuthGuard)
@Controller('v1/search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ApiOperation({ summary: 'Tìm kiếm tập trung (Global Search)' })
  async search(@Query('q') q: string, @Req() req: any) {
    return this.searchService.search(q, 10, req.user);
  }
}
