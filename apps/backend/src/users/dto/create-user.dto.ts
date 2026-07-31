import {
  IsString,
  IsEmail,
  IsOptional,
  IsNotEmpty,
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

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsIn(['user', 'superadmin'])
  @IsOptional()
  role?: UserRole;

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
