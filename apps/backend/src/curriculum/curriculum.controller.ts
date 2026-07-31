import { Controller, Get, Req } from '@nestjs/common';
import { Request } from 'express';
import { AuthUser } from '../auth/auth-user.type';
import { canAccessTrack } from '../auth/track-access.util';
import { CurriculumService } from './curriculum.service';

@Controller('curriculum')
export class CurriculumController {
  constructor(private readonly curriculumService: CurriculumService) {}

  @Get()
  getWorlds(@Req() req: Request) {
    const user = req.user as AuthUser;
    return this.curriculumService.getWorlds().map((world) => ({
      ...world,
      accessible: canAccessTrack(user, world.track),
    }));
  }
}
