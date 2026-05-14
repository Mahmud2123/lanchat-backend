import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('rooms')
  getRooms() {
    return this.chatService.getRooms();
  }

  @Get('rooms/:roomId/history')
  getHistory(
    @Param('roomId') roomId: string,
    @Query('limit') limit?: string,
  ) {
    return this.chatService.getRoomHistory(roomId, limit ? parseInt(limit) : 50);
  }
}
