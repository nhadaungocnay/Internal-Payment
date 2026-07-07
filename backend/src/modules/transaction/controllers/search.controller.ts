import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SearchService } from '../services/search.service';

@ApiTags('Unified Search')
@Controller('v1/search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ApiOperation({ summary: 'Tìm kiếm tập trung (Global Search)' })
  async search(@Query('q') q: string) {
    return this.searchService.search(q, 10);
  }
}
