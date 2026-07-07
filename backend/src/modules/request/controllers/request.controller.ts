import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { RequestService } from '../services/request.service';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';

@Controller('v1/requests')
@UseGuards(JwtAuthGuard)
export class RequestController {
  constructor(private readonly requestService: RequestService) {}

  @Post()
  async create(@Body() payload: any, @Req() req: any) {
    const userId = req.user?.userId || 'system';
    return this.requestService.create(payload, userId);
  }

  @Get()
  async findAll(@Query() query: any) {
    return this.requestService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.requestService.findOne(id);
  }

  @Post(':id/submit')
  async submit(@Param('id') id: string, @Body() payload: any, @Req() req: any) {
    const userId = req.user?.userId || 'system';
    return this.requestService.submit(id, userId, payload);
  }
}
