import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { MailService } from '../common/mail/mail.service';
import { LoginLog, LoginLogDocument } from './schemas/login-log.schema';
import {
  PasswordResetToken,
  PasswordResetTokenDocument,
} from './schemas/password-reset-token.schema';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { Track } from '../curriculum/curriculum.types';
import { UserRole } from '../users/schemas/user.schema';

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const GENERIC_RESET_MESSAGE =
  'যদি এই email-এ কোনো account থাকে, একটি reset link পাঠানো হয়েছে।';

export interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    allowedTracks: Track[];
    yearsOfExperience?: number;
    background?: string;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    @InjectModel(LoginLog.name)
    private readonly loginLogModel: Model<LoginLogDocument>,
    @InjectModel(PasswordResetToken.name)
    private readonly passwordResetTokenModel: Model<PasswordResetTokenDocument>,
  ) {}

  async login(loginDto: LoginDto, userAgent?: string): Promise<LoginResponse> {
    const user = await this.usersService.findByEmailWithPassword(
      loginDto.email,
    );
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const userId = String(user._id);
    await this.loginLogModel.create({ userId, userAgent });

    const payload: JwtPayload = { sub: userId, email: user.email };
    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: userId,
        name: user.name,
        email: user.email,
        role: user.role,
        allowedTracks: user.allowedTracks,
        yearsOfExperience: user.yearsOfExperience,
        background: user.background,
      },
    };
  }

  async register(
    registerDto: RegisterDto,
    userAgent?: string,
  ): Promise<LoginResponse> {
    const existing = await this.usersService.findByEmailWithPassword(
      registerDto.email,
    );
    if (existing) {
      throw new ConflictException('এই email দিয়ে ইতিমধ্যে একটি account আছে');
    }

    const passwordHash = await bcrypt.hash(registerDto.password, 10);
    await this.usersService.createFromRegistration({
      name: registerDto.name,
      email: registerDto.email,
      passwordHash,
      yearsOfExperience: registerDto.yearsOfExperience,
      background: registerDto.background,
    });

    return this.login(
      { email: registerDto.email, password: registerDto.password },
      userAgent,
    );
  }

  async getLoginStats(userId: string) {
    const [totalLogins, lastTwo] = await Promise.all([
      this.loginLogModel.countDocuments({ userId }).exec(),
      this.loginLogModel
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(2)
        .lean()
        .exec(),
    ]);
    // lastTwo[0] is the login that started this session; [1] is the previous one
    const previous = (lastTwo[1] ?? lastTwo[0]) as
      | (LoginLog & { createdAt?: Date })
      | undefined;
    return {
      totalLogins,
      lastLoginAt: previous?.createdAt ?? null,
    };
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user) {
      // Don't reveal whether the email exists — always return the same message
      return { message: GENERIC_RESET_MESSAGE };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');

    await this.passwordResetTokenModel.create({
      userId: String(user._id),
      tokenHash,
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    });

    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:1000',
    );
    const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;
    await this.mailService.sendPasswordResetEmail(user.email, resetUrl);

    return { message: GENERIC_RESET_MESSAGE };
  }

  async resetPassword(
    token: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const resetToken = await this.passwordResetTokenModel.findOne({
      tokenHash,
      used: false,
      expiresAt: { $gt: new Date() },
    });
    if (!resetToken) {
      throw new UnauthorizedException(
        'Reset link অবৈধ অথবা মেয়াদ শেষ হয়ে গেছে',
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.usersService.updatePasswordHash(resetToken.userId, passwordHash);

    resetToken.used = true;
    await resetToken.save();

    return { message: 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে' };
  }
}
