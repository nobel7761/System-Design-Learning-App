import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { AuthUser } from '../auth/auth-user.type';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { QuizService } from './quiz.service';

@Controller('quiz')
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  @Get('full/:lessonId')
  getFullQuiz(@Req() req: Request, @Param('lessonId') lessonId: string) {
    const user = req.user as AuthUser;
    return this.quizService.getFullQuizForLesson(user.userId, user, lessonId);
  }

  @Post('full/:lessonId/submit')
  submitFullQuiz(
    @Req() req: Request,
    @Param('lessonId') lessonId: string,
    @Body() submitQuizDto: SubmitQuizDto,
  ) {
    const user = req.user as AuthUser;
    return this.quizService.submitFullQuiz(
      user.userId,
      user,
      lessonId,
      submitQuizDto,
    );
  }

  @Get(':lessonId')
  getQuiz(@Req() req: Request, @Param('lessonId') lessonId: string) {
    const user = req.user as AuthUser;
    return this.quizService.getQuizForLesson(user.userId, user, lessonId);
  }

  @Post(':lessonId/submit')
  submitQuiz(
    @Req() req: Request,
    @Param('lessonId') lessonId: string,
    @Body() submitQuizDto: SubmitQuizDto,
  ) {
    const user = req.user as AuthUser;
    return this.quizService.submitQuiz(
      user.userId,
      user,
      lessonId,
      submitQuizDto,
    );
  }
}
