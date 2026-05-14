import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import * as path from 'path';
import * as express from 'express';
import { ServerOptions } from 'socket.io';

const logger = new Logger('Bootstrap');

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ── CORS: allow all LAN origins ──────────────────────────────────────
  const corsOrigin = process.env.CORS_ORIGIN || '*';
  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    credentials: corsOrigin !== '*',
  });

  // ── Global validation pipe ───────────────────────────────────────────
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // ── Serve uploaded files statically ─────────────────────────────────
  const uploadPath = process.env.UPLOAD_PATH || './uploads';
  app.use('/files', express.static(path.resolve(uploadPath)));

  // ── Socket.io adapter with LAN-friendly CORS ─────────────────────────
  class LanIoAdapter extends IoAdapter {
    createIOServer(port: number, options?: ServerOptions) {
      return super.createIOServer(port, {
        ...options,
        cors: { origin: '*', methods: ['GET', 'POST'] },
      });
    }
  }
  app.useWebSocketAdapter(new LanIoAdapter(app));

  // ── Bind to 0.0.0.0 so every LAN device can reach the server ─────────
  const port = parseInt(process.env.PORT || '3001', 10);
  await app.listen(port, '0.0.0.0');

  logger.log(`🚀  LANCHAT backend listening on  http://0.0.0.0:${port}`);
  logger.log(`📁  Static files served from       ${path.resolve(uploadPath)}`);
  logger.log(`🔌  Socket.io ready — CORS origin: ${corsOrigin}`);
}

bootstrap();
