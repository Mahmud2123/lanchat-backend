import { IsOptional, IsString, IsEnum } from 'class-validator';
import { UserStatus } from '../entities/user.entity';

export class UpdateUserDto {
  @IsOptional() @IsString()
  displayName?: string;

  @IsOptional() @IsEnum(UserStatus)
  status?: UserStatus;
}
