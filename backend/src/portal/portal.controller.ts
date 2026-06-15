import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { PortalService } from './portal.service';

@Controller('portal')
export class PortalController {
  constructor(private readonly portalService: PortalService) {}

  @Get('documents/:requesterId')
  async getMyDocuments(@Param('requesterId') requesterId: string) {
    return this.portalService.getMyDocuments(requesterId);
  }

  @Post('request')
  async createRequest(@Body() body: any) {
    return this.portalService.createRequest(body);
  }

  @Post('advance')
  async createAdvance(@Body() body: any) {
    return this.portalService.createAdvance(body);
  }

  @Post('payment')
  async createPayment(@Body() body: any) {
    return this.portalService.createPayment(body);
  }

  @Post('request/:id/submit')
  async submitRequest(@Param('id') id: string) {
    return this.portalService.submitRequest(id);
  }

  @Post('advance/:id/submit')
  async submitAdvance(@Param('id') id: string) {
    return this.portalService.submitAdvance(id);
  }

  @Post('payment/:id/submit')
  async submitPayment(@Param('id') id: string) {
    return this.portalService.submitPayment(id);
  }
}
