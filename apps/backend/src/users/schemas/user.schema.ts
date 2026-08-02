import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import type { Track } from '../../curriculum/curriculum.types';

export type UserRole = 'user' | 'superadmin';

export type UserDocument = User & Document;

@Schema({
  timestamps: true,
  toJSON: {
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      delete ret.passwordHash;
      return ret;
    },
  },
})
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  email: string;

  // Never returned by default; explicitly select('+passwordHash') when needed
  @Prop({ select: false })
  passwordHash?: string;

  @Prop()
  phone?: string;

  @Prop()
  address?: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ required: true, enum: ['user', 'superadmin'], default: 'user' })
  role: UserRole;

  /** Tracks (courses) this user is allowed to access — controlled by a superadmin */
  @Prop({ type: [String], default: ['devops'] })
  allowedTracks: Track[];

  @Prop()
  yearsOfExperience?: number;

  /** Free-text background, e.g. "৩ বছরের MERN developer" — used to personalize course content */
  @Prop()
  background?: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
