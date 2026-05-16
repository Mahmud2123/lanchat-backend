import {
  Controller, Post, UseInterceptors, UploadedFile,
  UseGuards, Request, BadRequestException, Get, Param, Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer'; // 1. Switch from diskStorage to memoryStorage
import { extname } from 'path';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ConfigService } from '@nestjs/config';

@Controller('files')
@UseGuards(JwtAuthGuard)
export class FilesController {
  constructor(private readonly config: ConfigService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(), // 2. Use memory storage to prevent Render disk write crashes
      limits: {
        fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB || '10') * 1024 * 1024),
      },
      fileFilter: (req, file, cb) => {
        const blocked = ['.exe', '.sh', '.bat', '.cmd', '.msi'];
        const ext = extname(file.originalname).toLowerCase();
        if (blocked.includes(ext)) {
          return cb(new BadRequestException(`File type ${ext} not allowed`), false);
        }
        cb(null, true);
      },
    }),
  )
  uploadFile(@UploadedFile() file: Express.Multer.File, @Request() req) {
    if (!file) throw new BadRequestException('No file provided');

    // Note: Since we are using memory storage, file.filename won't exist.
    // We can use the original name or generate a unique string here if needed.
    return {
      filename: file.originalname,
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      url: `/files/${file.originalname}`, 
      uploadedBy: req.user.id, // Safe now that JwtAuthGuard is receiving the token
    };
  }
}
