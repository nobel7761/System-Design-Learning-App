import {
  IsString,
  IsEmail,
  IsOptional,
  IsBoolean,
  IsIn,
  IsArray,
  IsNumber,
  Min,
} from 'class-validator';
import { Track } from '../../curriculum/curriculum.types';
import { UserRole } from '../schemas/user.schema';

const TRACKS: Track[] = [
  'system-design',
  'docker',
  'ai-mastery',
  'dsa',
  'devops',
];

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsIn(['user', 'superadmin'])
  @IsOptional()
  role?: UserRole;

  /** Superadmin sets this to grant/revoke per-course access */
  @IsArray()
  @IsIn(TRACKS, { each: true })
  @IsOptional()
  allowedTracks?: Track[];

  @IsNumber()
  @Min(0)
  @IsOptional()
  yearsOfExperience?: number;

  @IsString()
  @IsOptional()
  background?: string;
}
