import { Controller, Get, Param, Req } from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { ProgressService } from './progress.service';
import { AuthUser } from '../auth/auth-user.type';

@Controller('progress')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get('dashboard')
  getDashboard(@Req() req: Request) {
    const user = req.user as AuthUser;
    return this.progressService.getDashboard(user.userId, user);
  }

  /** Superadmin-only: view any user's progress dashboard */
  @Roles('superadmin')
  @Get('dashboard/:userId')
  getDashboardForUser(@Param('userId') userId: string) {
    // A superadmin viewing someone else's dashboard should see it exactly as
    // that user would (their own allowedTracks), not with superadmin-wide access.
    return this.progressService.getDashboardAsOwner(userId);
  }

  @Get('syllabus')
  getSyllabus(@Req() req: Request) {
    const user = req.user as AuthUser;
    return this.progressService.getSyllabus(user.userId, user);
  }

  /** Superadmin-only: every learner ranked by total XP */
  @Roles('superadmin')
  @Get('leaderboard')
  getLeaderboard() {
    return this.progressService.getLeaderboard();
  }
}
