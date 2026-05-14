import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, OneToMany,
} from 'typeorm';
import { Message } from '../../chat/entities/message.entity';

export enum UserStatus {
  ONLINE  = 'online',
  OFFLINE = 'offline',
  AWAY    = 'away',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  username: string;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  password: string;

  @Column({ nullable: true })
  displayName: string;

  @Column({ nullable: true })
  avatarUrl: string;

  @Column({ type: 'text', default: UserStatus.OFFLINE })
  status: UserStatus;

  @Column({ default: false })
  isTyping: boolean;

  @Column({ nullable: true })
  socketId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Message, (msg) => msg.sender)
  messages: Message[];
}
