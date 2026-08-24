import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBearerAuth,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { AttachmentService } from '../services/attachment.service';
import { UploadAttachmentDto } from '../dto/upload-attachment.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';

@ApiTags('Attachments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/attachments')
export class AttachmentController {
  constructor(private readonly attachmentService: AttachmentService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload an attachment file' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadAttachmentDto,
    @Req() req: any,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn tập tin để tải lên.');
    }
    const UUID_REGEX =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const rawUserId = req.user?.userId || req.user?.id;
    const userId =
      rawUserId && UUID_REGEX.test(rawUserId)
        ? rawUserId
        : '00000000-0000-0000-0000-000000000000';
    return this.attachmentService.uploadFile(file, dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List attachments by reference record' })
  async findAll(
    @Query('referenceModel') referenceModel: string,
    @Query('referenceId') referenceId: string,
    @Req() req: any,
  ) {
    const userId = req.user?.id || req.user?.userId;
    const userRoles = req.user?.roles || [];
    return this.attachmentService.findByReference(
      referenceModel,
      referenceId,
      userId,
      userRoles,
    );
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download attachment binary file' })
  async download(
    @Param('id') id: string,
    @Req() req: any,
    @Res() res: Response,
  ) {
    const userId = req.user?.id || req.user?.userId;
    const userRoles = req.user?.roles || [];
    const { attachment, filePath } =
      await this.attachmentService.getDownloadStream(id, userId, userRoles);
    return res.download(filePath, attachment.FileName);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete attachment file' })
  async deleteAttachment(@Param('id') id: string, @Req() req: any) {
    const userId = req.user?.id || req.user?.userId;
    const userRoles = req.user?.roles || [];
    return this.attachmentService.deleteAttachment(id, userId, userRoles);
  }
}
