import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Track } from '../curriculum/curriculum.types';

/** Every new self-registered account starts with the AWS & DevOps course unlocked. */
export const DEFAULT_ALLOWED_TRACKS: Track[] = ['devops'];

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const createdUser = new this.userModel(createUserDto);
    return createdUser.save();
  }

  async findAll(): Promise<User[]> {
    return this.userModel.find().exec();
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .exec();
  }

  /** Self-service registration: always role 'user', starts with the default course access. */
  async createFromRegistration(data: {
    name: string;
    email: string;
    passwordHash: string;
    yearsOfExperience: number;
    background: string;
  }): Promise<User> {
    const createdUser = new this.userModel({
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash: data.passwordHash,
      yearsOfExperience: data.yearsOfExperience,
      background: data.background,
      role: 'user',
      allowedTracks: DEFAULT_ALLOWED_TRACKS,
    });
    return createdUser.save();
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(id, { passwordHash }).exec();
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const updatedUser = await this.userModel
      .findByIdAndUpdate(id, updateUserDto, { new: true })
      .exec();
    if (!updatedUser) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return updatedUser;
  }

  async remove(id: string): Promise<void> {
    const result = await this.userModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
  }
}
