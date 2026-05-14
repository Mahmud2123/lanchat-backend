import {
  Controller, Post, UseInterceptors, UploadedFile,
  UseGuards, Request, BadRequestException, Get, Param, Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { v4 as uuid } from 'uuid';
import { Response } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ConfigService } from '@nestjs/config';

@Controller('files')
@UseGuards(JwtAuthGuard)
export class FilesController {
  constructor(private readonly config: ConfigService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadPath = process.env.UPLOAD_PATH || './uploads';
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          cb(null, `${uuid()}${extname(file.originalname)}`);
        },
      }),
      limits: {
        fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB || '10') * 1024 * 1024),
      },
      fileFilter: (req, file, cb) => {
        // Allow images, documents, audio — block executables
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
    return {
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      url: `/files/${file.filename}`,
      uploadedBy: req.user.id,
    };
  }
}
