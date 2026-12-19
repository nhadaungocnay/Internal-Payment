import { Module } from '@nestjs/common';
import { FileService } from './file.service';

// ttnb#416: legacy /files endpoints disabled. They bypassed the attachment
// ACL (download by bare filename, shared uploads dir). All file access
// goes through AttachmentModule (checkAttachmentAccess) now. Controller
// and service files are kept for reference only.
@Module({
  controllers: [],
  providers: [FileService],
})
export class FileModule {}
