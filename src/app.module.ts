import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ChatModule } from './chat/chat.module';
import { FilesModule } from './files/files.module';
import { User } from './users/entities/user.entity';
import { Message } from './chat/entities/message.entity';
import { Room } from './chat/entities/room.entity';

@Module({
  imports: [
    // ── Env config ─────────────────────────────────────────────────────
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),

    // ── SQLite via TypeORM ──────────────────────────────────────────────
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'better-sqlite3',
        database: config.get<string>('DB_PATH', './data/lanchat.db'),
        entities: [User, Message, Room],
        synchronize: true,        // auto-creates tables; disable in production if you use migrations
        logging: process.env.NODE_ENV === 'development',
      }),
      inject: [ConfigService],
    }),

    AuthModule,
    UsersModule,
    ChatModule,
    FilesModule,
  ],
})
export class AppModule {}
