import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthUser } from '../auth/auth-user.type';
import { ChatService } from './chat.service';
import { SendMessageDto } from './dto/send-message.dto';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get(':lessonId')
  async getHistory(@Req() req: Request, @Param('lessonId') lessonId: string) {
    const user = req.user as AuthUser;
    const messages = await this.chatService.getHistory(user.userId, lessonId);
    return { lessonId, messages };
  }

  @Post(':lessonId')
  async sendMessage(
    @Req() req: Request,
    @Param('lessonId') lessonId: string,
    @Body() dto: SendMessageDto,
  ) {
    const user = req.user as AuthUser;
    return this.chatService.sendMessage(
      user.userId,
      lessonId,
      dto.message,
      dto.imageBase64,
      dto.imageMimeType,
    );
  }

  @Delete(':lessonId')
  async clearHistory(@Req() req: Request, @Param('lessonId') lessonId: string) {
    const user = req.user as AuthUser;
    await this.chatService.clearHistory(user.userId, lessonId);
    return { ok: true };
  }
}
