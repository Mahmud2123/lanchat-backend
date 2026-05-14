import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, OneToMany,
} from 'typeorm';
import { Message } from './message.entity';

@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ default: false })
  isDirect: boolean;        // true for 1-on-1 DM rooms

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Message, (msg) => msg.room)
  messages: Message[];
}
