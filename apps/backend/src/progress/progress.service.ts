import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthService } from '../auth/auth.service';
import { TrackAccess, canAccessTrack } from '../auth/track-access.util';
import { UsersService } from '../users/users.service';
import { UserDocument } from '../users/schemas/user.schema';
import { CurriculumService } from '../curriculum/curriculum.service';
import { LessonType, Track } from '../curriculum/curriculum.types';
import {
  LessonProgress,
  LessonProgressDocument,
} from './schemas/lesson-progress.schema';
import { SessionLog, SessionLogDocument } from './schemas/session-log.schema';
import { Streak, StreakDocument } from './schemas/streak.schema';

const WEEKLY_GOAL = 4;

const LEVELS: { xp: number; title: string }[] = [
  { xp: 0, title: 'Intern' },
  { xp: 300, title: 'Junior Engineer' },
  { xp: 800, title: 'Engineer' },
  { xp: 1600, title: 'Senior Engineer' },
  { xp: 2800, title: 'Staff Engineer' },
  { xp: 4500, title: 'Principal Engineer' },
  { xp: 7000, title: 'Distinguished Architect' },
];

const ALL_TRACKS: Track[] = [
  'system-design',
  'docker',
  'ai-mastery',
  'dsa',
  'devops',
];

export type LessonStatus = 'done' | 'current' | 'locked';

@Injectable()
export class ProgressService {
  private readonly timeZone: string;

  constructor(
    private readonly curriculumService: CurriculumService,
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    @InjectModel(LessonProgress.name)
    private readonly lessonProgressModel: Model<LessonProgressDocument>,
    @InjectModel(SessionLog.name)
    private readonly sessionLogModel: Model<SessionLogDocument>,
    @InjectModel(Streak.name)
    private readonly streakModel: Model<StreakDocument>,
  ) {
    this.timeZone = this.configService.get<string>(
      'APP_TIMEZONE',
      'Asia/Dhaka',
    );
  }

  /** Local date as YYYY-MM-DD in the configured study timezone */
  localDateStr(date: Date = new Date()): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: this.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  }

  private addDays(dateStr: string, days: number): string {
    const d = new Date(`${dateStr}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }

  private weekMonday(dateStr: string): string {
    const dow = (new Date(`${dateStr}T12:00:00Z`).getUTCDay() + 6) % 7; // 0 = Monday
    return this.addDays(dateStr, -dow);
  }

  /** Per-track weekly streak, computed from that track's own session dates. */
  private computeWeeklyStreak(
    dates: string[],
    today: string,
  ): { current: number; longest: number } {
    const perWeekCount = new Map<string, number>();
    for (const date of new Set(dates)) {
      const monday = this.weekMonday(date);
      perWeekCount.set(monday, (perWeekCount.get(monday) ?? 0) + 1);
    }

    const qualifyingWeeks = Array.from(perWeekCount.entries())
      .filter(([, count]) => count >= WEEKLY_GOAL)
      .map(([monday]) => monday)
      .sort();

    if (qualifyingWeeks.length === 0) return { current: 0, longest: 0 };

    let longest = 1;
    let run = 1;
    for (let i = 1; i < qualifyingWeeks.length; i++) {
      run =
        this.addDays(qualifyingWeeks[i - 1], 7) === qualifyingWeeks[i]
          ? run + 1
          : 1;
      longest = Math.max(longest, run);
    }

    const thisWeekMonday = this.weekMonday(today);
    const lastQualifying = qualifyingWeeks[qualifyingWeeks.length - 1];
    const gapWeeks =
      (new Date(`${thisWeekMonday}T00:00:00Z`).getTime() -
        new Date(`${lastQualifying}T00:00:00Z`).getTime()) /
      (7 * 24 * 3600 * 1000);

    let current = 0;
    if (gapWeeks <= 1) {
      current = 1;
      for (let i = qualifyingWeeks.length - 1; i > 0; i--) {
        if (this.addDays(qualifyingWeeks[i - 1], 7) === qualifyingWeeks[i]) {
          current++;
        } else {
          break;
        }
      }
    }

    return { current, longest };
  }

  async getDoneLessonIds(userId: string): Promise<Set<string>> {
    const docs = await this.lessonProgressModel
      .find({ userId })
      .select('lessonId bestScore')
      .lean()
      .exec();
    return new Set(docs.map((d) => d.lessonId));
  }

  /** The first lesson in course order that is not done = today's lesson */
  async getCurrentLessonId(userId: string): Promise<string | null> {
    const done = await this.getDoneLessonIds(userId);
    const ordered = this.curriculumService.getOrderedLessonIds();
    return ordered.find((id) => !done.has(id)) ?? null;
  }

  /**
   * Devops labs (type 'workshop') and exams (type 'mock') are optional —
   * they can be taken any time and never block or gate progression. Only
   * regular class lectures (type 'lesson') form the sequential lock chain.
   */
  private isOptionalLesson(track: Track, type: LessonType): boolean {
    return track === 'devops' && type !== 'lesson';
  }

  /** Per-track lesson statuses, honoring optional (non-gating) lesson types. */
  private computeStatusesForTrack(
    track: Track,
    done: Set<string>,
  ): Map<string, LessonStatus> {
    const ordered = this.curriculumService.getOrderedLessonIdsByTrack(track);
    // Content-less placeholders and optional lessons must not block
    // progression — the gating "current" lesson is the first unfinished,
    // content-ready, non-optional lesson.
    const gatingCurrentId = ordered.find((id) => {
      if (done.has(id)) return false;
      const lesson = this.curriculumService.getLesson(id);
      return lesson.contentReady && !this.isOptionalLesson(track, lesson.type);
    });

    const statuses = new Map<string, LessonStatus>();
    for (const id of ordered) {
      if (done.has(id)) {
        statuses.set(id, 'done');
        continue;
      }
      const lesson = this.curriculumService.getLesson(id);
      if (this.isOptionalLesson(track, lesson.type)) {
        statuses.set(id, lesson.contentReady ? 'current' : 'locked');
        continue;
      }
      statuses.set(id, id === gatingCurrentId ? 'current' : 'locked');
    }
    return statuses;
  }

  async getLessonStatus(
    userId: string,
    lessonId: string,
  ): Promise<LessonStatus> {
    const done = await this.getDoneLessonIds(userId);
    const track = this.curriculumService.getLessonTrack(lessonId);
    return this.computeStatusesForTrack(track, done).get(lessonId) ?? 'locked';
  }

  async completeLesson(
    userId: string,
    lessonId: string,
    score: number,
    xpEarned: number,
    timeSpentSec: number,
  ): Promise<void> {
    const now = new Date();
    const today = this.localDateStr(now);

    const existing = await this.lessonProgressModel
      .findOne({ userId, lessonId })
      .exec();
    if (existing) {
      if (score > existing.bestScore) {
        existing.bestScore = score;
        await existing.save();
      }
    } else {
      await this.lessonProgressModel.create({
        userId,
        lessonId,
        status: 'done',
        bestScore: score,
        completedAt: now,
        timeSpentSec,
      });
    }

    await this.sessionLogModel.create({
      userId,
      date: today,
      lessonId,
      xpEarned,
      timeSpentSec,
    });

    await this.updateStreak(userId, today);
  }

  private async updateStreak(userId: string, today: string): Promise<void> {
    let streak = await this.streakModel.findOne({ userId }).exec();
    if (!streak) {
      streak = new this.streakModel({ userId });
    }

    streak.lastStudyDate = today;

    // Compute this week's Monday
    const todayDate = new Date(`${today}T12:00:00Z`);
    const dayOfWeek = (todayDate.getUTCDay() + 6) % 7; // 0 = Monday
    const thisWeekMonday = this.addDays(today, -dayOfWeek);

    // Count unique study days this week
    const thisWeekDates = Array.from({ length: 7 }, (_, i) =>
      this.addDays(thisWeekMonday, i),
    );
    const thisWeekLogs = await this.sessionLogModel
      .find({ userId, date: { $in: thisWeekDates } })
      .select('date')
      .lean()
      .exec();
    const uniqueStudyDays = new Set(thisWeekLogs.map((l) => l.date)).size;

    // Once per week: if we hit the goal and haven't already recorded this week
    if (
      uniqueStudyDays >= WEEKLY_GOAL &&
      streak.lastStreakWeek !== thisWeekMonday
    ) {
      const prevWeekMonday = this.addDays(thisWeekMonday, -7);
      const isConsecutive = streak.lastStreakWeek === prevWeekMonday;
      streak.currentCount = isConsecutive ? streak.currentCount + 1 : 1;
      streak.longestCount = Math.max(streak.longestCount, streak.currentCount);
      streak.lastStreakWeek = thisWeekMonday;
    }

    await streak.save();
  }

  /** Daily session counts for the last `days` days (oldest → newest), for a calendar heatmap */
  private buildHeatmap(
    allLogs: { date: string }[],
    today: string,
    days: number,
  ) {
    const counts = new Map<string, number>();
    for (const log of allLogs) {
      counts.set(log.date, (counts.get(log.date) ?? 0) + 1);
    }
    return Array.from({ length: days }, (_, i) => {
      const date = this.addDays(today, -(days - 1 - i));
      return { date, count: counts.get(date) ?? 0 };
    });
  }

  private levelFromXp(totalXp: number) {
    let level = 1;
    let title = LEVELS[0].title;
    for (let i = 0; i < LEVELS.length; i++) {
      if (totalXp >= LEVELS[i].xp) {
        level = i + 1;
        title = LEVELS[i].title;
      }
    }
    const next = LEVELS[level] ?? null;
    return {
      level,
      title,
      nextLevelXp: next ? next.xp : null,
    };
  }

  async getSyllabus(userId: string, access: TrackAccess) {
    const done = await this.getDoneLessonIds(userId);
    const scores = await this.lessonProgressModel
      .find({ userId })
      .select('lessonId bestScore')
      .lean()
      .exec();
    const scoreByLesson = new Map(scores.map((s) => [s.lessonId, s.bestScore]));

    // Per-track lesson statuses (each track has independent locking)
    const trackStatuses = new Map<Track, Map<string, LessonStatus>>();
    for (const track of ALL_TRACKS) {
      trackStatuses.set(track, this.computeStatusesForTrack(track, done));
    }

    return this.curriculumService.getWorlds().map((world) => {
      const statuses = trackStatuses.get(world.track);
      const lessons = world.lessons.map((lesson) => ({
        ...lesson,
        status: statuses?.get(lesson.id) ?? ('locked' as LessonStatus),
        bestScore: scoreByLesson.get(lesson.id) ?? null,
      }));
      const doneCount = lessons.filter((l) => l.status === 'done').length;
      return {
        id: world.id,
        order: world.order,
        track: world.track,
        title: world.title,
        titleEn: world.titleEn,
        description: world.description,
        milestone: world.milestone ?? null,
        moduleNo: world.moduleNo ?? null,
        accessible: canAccessTrack(access, world.track),
        doneCount,
        totalCount: lessons.length,
        percent: lessons.length
          ? Math.round((doneCount / lessons.length) * 100)
          : 0,
        lessons,
      };
    });
  }

  async getDashboard(userId: string, access: TrackAccess) {
    const [syllabus, streak, allLogs, loginStats] = await Promise.all([
      this.getSyllabus(userId, access),
      this.streakModel.findOne({ userId }).lean().exec(),
      this.sessionLogModel
        .find({ userId })
        .select('lessonId xpEarned timeSpentSec date')
        .lean()
        .exec(),
      this.authService.getLoginStats(userId),
    ]);

    const totalXp = allLogs.reduce((a, l) => a + l.xpEarned, 0);
    const totalTimeSec = allLogs.reduce((a, l) => a + l.timeSpentSec, 0);

    // Current week (Mon..Sun) study map
    const today = this.localDateStr();
    const todayDate = new Date(`${today}T12:00:00Z`);
    const dayOfWeek = (todayDate.getUTCDay() + 6) % 7; // 0 = Monday
    const monday = this.addDays(today, -dayOfWeek);
    const weekDates = Array.from({ length: 7 }, (_, i) =>
      this.addDays(monday, i),
    );
    const studiedDates = new Set(
      allLogs.filter((l) => weekDates.includes(l.date)).map((l) => l.date),
    );
    const week = weekDates.map((date) => ({
      date,
      studied: studiedDates.has(date),
      isToday: date === today,
    }));

    // Per-track current lesson and progress
    const buildTrackSummary = (track: Track) => {
      const trackWorlds = syllabus.filter((w) => w.track === track);
      const trackLessonIds = new Set(
        trackWorlds.flatMap((w) => w.lessons.map((l) => l.id)),
      );
      const done = trackWorlds.reduce((a, w) => a + w.doneCount, 0);
      const total = trackWorlds.reduce((a, w) => a + w.totalCount, 0);

      const trackLogs = allLogs.filter((l) => trackLessonIds.has(l.lessonId));
      const xpEarned = trackLogs.reduce((a, l) => a + l.xpEarned, 0);
      const trackTimeSec = trackLogs.reduce((a, l) => a + l.timeSpentSec, 0);
      const sessionsThisWeek = trackLogs.filter((l) =>
        weekDates.includes(l.date),
      ).length;

      let currentLesson: Record<string, unknown> | null = null;
      for (const world of trackWorlds) {
        // Prefer the gating lecture over an optional (always-open) lab/exam
        // that happens to also be 'current', so "continue learning" points
        // at the sequential lesson rather than an anytime-available extra.
        const cur =
          world.lessons.find(
            (l) => l.status === 'current' && l.type === 'lesson',
          ) ?? world.lessons.find((l) => l.status === 'current');
        if (cur) {
          currentLesson = {
            ...cur,
            worldId: world.id,
            worldTitle: world.title,
            worldTitleEn: world.titleEn,
          };
          break;
        }
      }

      const weekDays = weekDates.map((date) => ({
        date,
        studied: trackLogs.some((l) => l.date === date),
        isToday: date === today,
      }));

      const { level: trackLevel, title: trackLevelTitle } =
        this.levelFromXp(xpEarned);

      const worlds = trackWorlds.map((w) => ({
        id: w.id,
        title: w.title,
        milestone: w.milestone ?? null,
        moduleNo: w.moduleNo ?? null,
        doneCount: w.doneCount,
        totalCount: w.totalCount,
        percent: w.percent,
        lessons: w.lessons.map((l) => ({
          id: l.id,
          title: l.title,
          type: l.type,
          status: l.status,
          contentReady: l.contentReady,
        })),
      }));

      return {
        accessible: canAccessTrack(access, track),
        done,
        total,
        percent: total ? Math.round((done / total) * 100) : 0,
        xpEarned,
        totalTimeSec: trackTimeSec,
        sessionsThisWeek,
        totalSessions: trackLogs.length,
        streak: this.computeWeeklyStreak(
          trackLogs.map((l) => l.date),
          today,
        ),
        level: { level: trackLevel, title: trackLevelTitle },
        currentLesson,
        weekDays,
        worlds,
      };
    };

    const totalLessons = this.curriculumService.getTotalLessonCount();
    const doneLessons = syllabus.reduce((acc, w) => acc + w.doneCount, 0);

    return {
      tracks: {
        'system-design': buildTrackSummary('system-design'),
        docker: buildTrackSummary('docker'),
        'ai-mastery': buildTrackSummary('ai-mastery'),
        dsa: buildTrackSummary('dsa'),
        devops: buildTrackSummary('devops'),
      },
      streak: {
        current: streak?.currentCount ?? 0,
        longest: streak?.longestCount ?? 0,
        freezeTokens: streak?.freezeTokens ?? 0,
        studiedToday: streak?.lastStudyDate === today,
      },
      xp: { total: totalXp, ...this.levelFromXp(totalXp) },
      week: {
        days: week,
        studiedCount: studiedDates.size,
        goal: WEEKLY_GOAL,
      },
      totals: {
        doneLessons,
        totalLessons,
        percent: Math.round((doneLessons / totalLessons) * 100),
        totalTimeSec,
        totalSessions: allLogs.length,
      },
      heatmap: this.buildHeatmap(allLogs, today, 365),
      worlds: syllabus.map((w) => ({
        id: w.id,
        order: w.order,
        title: w.title,
        titleEn: w.titleEn,
        description: w.description,
        accessible: w.accessible,
        doneCount: w.doneCount,
        totalCount: w.totalCount,
        percent: w.percent,
      })),
      activity: loginStats,
    };
  }

  /** Superadmin viewing another user's dashboard sees it with THAT user's own access, not their own. */
  async getDashboardAsOwner(userId: string) {
    const owner = await this.usersService.findOne(userId);
    return this.getDashboard(userId, {
      role: owner.role,
      allowedTracks: owner.allowedTracks,
    });
  }

  /** Superadmin-only: every learner ranked by total XP, for the admin leaderboard. */
  async getLeaderboard() {
    const [users, xpByUser, doneByUser] = await Promise.all([
      this.usersService.findAll(),
      this.sessionLogModel.aggregate<{
        _id: string;
        totalXp: number;
        totalSessions: number;
        totalTimeSec: number;
      }>([
        {
          $group: {
            _id: '$userId',
            totalXp: { $sum: '$xpEarned' },
            totalSessions: { $sum: 1 },
            totalTimeSec: { $sum: '$timeSpentSec' },
          },
        },
      ]),
      this.lessonProgressModel.aggregate<{ _id: string; doneLessons: number }>([
        { $group: { _id: '$userId', doneLessons: { $sum: 1 } } },
      ]),
    ]);

    const xpMap = new Map(xpByUser.map((x) => [x._id, x]));
    const doneMap = new Map(doneByUser.map((d) => [d._id, d.doneLessons]));
    const totalLessons = this.curriculumService.getTotalLessonCount();

    const entries = users
      .filter((u) => u.role === 'user')
      .map((u) => {
        const userId = String((u as UserDocument)._id);
        const xp = xpMap.get(userId);
        const totalXp = xp?.totalXp ?? 0;
        const doneLessons = doneMap.get(userId) ?? 0;
        return {
          userId,
          name: u.name,
          email: u.email,
          background: u.background,
          totalXp,
          ...this.levelFromXp(totalXp),
          doneLessons,
          totalLessons,
          percent: totalLessons
            ? Math.round((doneLessons / totalLessons) * 100)
            : 0,
          totalSessions: xp?.totalSessions ?? 0,
          totalTimeSec: xp?.totalTimeSec ?? 0,
        };
      });

    entries.sort((a, b) => b.totalXp - a.totalXp);
    return entries;
  }
}
