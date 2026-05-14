import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message, MessageType } from './entities/message.entity';
import { Room } from './entities/room.entity';

interface SaveMessageArgs {
  content: string;
  roomId: string;
  senderId: string;
  type?: MessageType;
  fileUrl?: string;
}

@Injectable()
export class ChatService implements OnModuleInit {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
    @InjectRepository(Room)
    private readonly roomRepo: Repository<Room>,
  ) {}

  // Ensure the default "Global" room exists on startup
  async onModuleInit() {
    const exists = await this.roomRepo.findOne({ where: { name: 'Global' } });
    if (!exists) {
      await this.roomRepo.save(
        this.roomRepo.create({ name: 'Global', description: 'LAN-wide chat room' }),
      );
    }
  }

  async saveMessage(args: SaveMessageArgs): Promise<Message> {
    const room = await this.roomRepo.findOne({ where: { id: args.roomId } });
    if (!room) throw new NotFoundException(`Room ${args.roomId} not found`);

    const msg = this.messageRepo.create({
      content: args.content,
      type: args.type || MessageType.TEXT,
      fileUrl: args.fileUrl,
      roomId: args.roomId,
      sender: { id: args.senderId } as any,
    });
    return this.messageRepo.save(msg);
  }

  async getRoomHistory(roomId: string, limit = 50): Promise<Message[]> {
    return this.messageRepo.find({
      where: { roomId },
      relations: ['sender'],
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async getRooms(): Promise<Room[]> {
    return this.roomRepo.find({ order: { name: 'ASC' } });
  }

  async createRoom(name: string, description?: string, isDirect = false): Promise<Room> {
    const exists = await this.roomRepo.findOne({ where: { name } });
    if (exists) return exists;
    return this.roomRepo.save(this.roomRepo.create({ name, description, isDirect }));
  }

  async getGlobalRoomId(): Promise<string> {
    const room = await this.roomRepo.findOne({ where: { name: 'Global' } });
    return room?.id;
  }
}
