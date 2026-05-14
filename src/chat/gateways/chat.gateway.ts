import {
  WebSocketGateway, WebSocketServer,
  SubscribeMessage, MessageBody, ConnectedSocket,
  OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../../users/users.service';
import { ChatService } from '../chat.service';
import { SendMessageDto } from '../dto/send-message.dto';
import { SignalPayload } from '../dto/signal.dto';
import { TypingPayload } from '../dto/typing.dto';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/chat',
})
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  // socketId → userId map for fast lookup
  private socketUserMap = new Map<string, string>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly chatService: ChatService,
  ) {}

  afterInit() {
    this.logger.log('ChatGateway initialised — WebRTC signaling ready');
  }

  // ── Connection lifecycle ─────────────────────────────────────────────────
  async handleConnection(client: Socket) {
    try {
      const token = this.extractToken(client);
      const payload = this.jwtService.verify(token);
      const user = await this.usersService.findById(payload.sub);

      client.data.userId = user.id;
      client.data.username = user.username;
      this.socketUserMap.set(client.id, user.id);

      await this.usersService.setOnline(user.id, client.id);

      // Auto-join the global room
      client.join('room:global');

      // Broadcast updated presence to everyone
      this.server.emit('user:online', {
        userId: user.id,
        username: user.username,
        socketId: client.id,
      });

      this.logger.log(
        `[CONNECT] ${user.username} (${user.id}) — socket ${client.id}`,
      );
    } catch {
      this.logger.warn(`[CONNECT] Rejected unauthenticated socket ${client.id}`);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = this.socketUserMap.get(client.id);
    if (userId) {
      await this.usersService.setOffline(userId);
      this.socketUserMap.delete(client.id);
      this.server.emit('user:offline', { userId });
      this.logger.log(`[DISCONNECT] userId=${userId} socket=${client.id}`);
    }
  }

  // ── Text Messaging ───────────────────────────────────────────────────────
  @SubscribeMessage('message:send')
  async handleMessage(
    @MessageBody() dto: SendMessageDto,
    @ConnectedSocket() client: Socket,
  ) {
    // Persist FIRST, then broadcast — no data loss on crash
    const saved = await this.chatService.saveMessage({
      ...dto,
      senderId: client.data.userId,
    });

    // Broadcast to everyone in the room (including sender for confirmation)
    this.server.to(`room:${dto.roomId}`).emit('message:new', saved);
    return { status: 'ok', messageId: saved.id };
  }

  // ── Room Management ──────────────────────────────────────────────────────
  @SubscribeMessage('room:join')
  async handleJoinRoom(
    @MessageBody() { roomId }: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(`room:${roomId}`);
    const history = await this.chatService.getRoomHistory(roomId, 50);
    client.emit('room:history', history);
    this.logger.log(`[ROOM:JOIN] ${client.data.username} joined room ${roomId}`);
    return { status: 'ok' };
  }

  @SubscribeMessage('room:leave')
  handleLeaveRoom(
    @MessageBody() { roomId }: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(`room:${roomId}`);
    return { status: 'ok' };
  }

  // ── Typing Indicator ─────────────────────────────────────────────────────
  @SubscribeMessage('typing')
  async handleTyping(
    @MessageBody() { roomId, isTyping }: TypingPayload,
    @ConnectedSocket() client: Socket,
  ) {
    await this.usersService.setTyping(client.data.userId, isTyping);
    client.to(`room:${roomId}`).emit('typing', {
      userId: client.data.userId,
      username: client.data.username,
      isTyping,
      roomId,
    });
  }

  // ── WebRTC Signaling ─────────────────────────────────────────────────────
  // Relay offer / answer / ice-candidate between two peers by userId.
  // The server never touches the SDP content — pure relay.
  @SubscribeMessage('signal:exchange')
  async handleSignal(
    @MessageBody() payload: SignalPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const { targetUserId, signal } = payload;

    // Find the target's current socket id
    const targetUser = await this.usersService.findById(targetUserId);
    if (!targetUser?.socketId) {
      return { status: 'error', message: 'Target user is offline' };
    }

    this.server.to(targetUser.socketId).emit('signal:incoming', {
      fromUserId: client.data.userId,
      fromUsername: client.data.username,
      signal,
    });

    this.logger.debug(
      `[SIGNAL] ${signal.type} relayed from ${client.data.userId} → ${targetUserId}`,
    );
    return { status: 'ok' };
  }

  // ── Helpers ──────────────────────────────────────────────────────────────
  private extractToken(client: Socket): string {
    const auth = client.handshake.auth?.token as string;
    if (auth) return auth.replace('Bearer ', '');
    const query = client.handshake.query?.token as string;
    if (query) return query;
    throw new Error('No token');
  }
}
