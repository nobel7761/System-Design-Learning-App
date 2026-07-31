export type LessonType =
  | "lesson"
  | "boss"
  | "dojo"
  | "mock"
  | "workshop"
  | "deep-dive"
  | "project";
export type LessonStatus = "done" | "current" | "locked";
export type QuizDifficulty = "easy" | "medium" | "hard";
export type Track =
  | "system-design"
  | "docker"
  | "ai-mastery"
  | "dsa"
  | "devops";

export type UserRole = "user" | "superadmin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  allowedTracks: Track[];
  yearsOfExperience?: number;
  background?: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface AdminUserRow extends AuthUser {
  isActive: boolean;
  createdAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  email: string;
  background?: string;
  totalXp: number;
  level: number;
  title: string;
  nextLevelXp: number | null;
  doneLessons: number;
  totalLessons: number;
  percent: number;
  totalSessions: number;
  totalTimeSec: number;
}

export interface SyllabusLesson {
  id: string;
  order: number;
  title: string;
  titleEn: string;
  type: LessonType;
  estMinutes: number;
  contentReady: boolean;
  status: LessonStatus;
  bestScore: number | null;
}

export interface Milestone {
  id: string;
  order: number;
  title: string;
}

export interface SyllabusWorld {
  id: string;
  order: number;
  track: Track;
  title: string;
  titleEn: string;
  description: string;
  milestone?: Milestone | null;
  moduleNo?: number | null;
  /** Whether the logged-in user has been granted access to this track */
  accessible: boolean;
  doneCount: number;
  totalCount: number;
  percent: number;
  lessons: SyllabusLesson[];
}

export type DashboardWorld = Omit<SyllabusWorld, "lessons">;

export interface TrackCurrentLesson extends SyllabusLesson {
  worldId: string;
  worldTitle: string;
  worldTitleEn: string;
}

export interface TrackWeekDay {
  date: string;
  studied: boolean;
  isToday: boolean;
}

export interface TrackLessonMini {
  id: string;
  title: string;
  type: string;
  status: LessonStatus;
  contentReady: boolean;
}

export interface TrackWorldMini {
  id: string;
  title: string;
  milestone?: Milestone | null;
  moduleNo?: number | null;
  doneCount: number;
  totalCount: number;
  percent: number;
  lessons?: TrackLessonMini[];
}

export interface TrackSummary {
  /** Whether the logged-in user has been granted access to this track */
  accessible: boolean;
  done: number;
  total: number;
  percent: number;
  xpEarned: number;
  totalTimeSec: number;
  sessionsThisWeek: number;
  totalSessions: number;
  streak: { current: number; longest: number };
  level: { level: number; title: string };
  currentLesson: TrackCurrentLesson | null;
  weekDays: TrackWeekDay[];
  worlds: TrackWorldMini[];
}

export interface HeatmapDay {
  date: string;
  count: number;
}

export interface Dashboard {
  tracks: {
    "system-design": TrackSummary;
    docker: TrackSummary;
    "ai-mastery": TrackSummary;
    dsa: TrackSummary;
    devops: TrackSummary;
  };
  streak: {
    current: number;
    longest: number;
    freezeTokens: number;
    studiedToday: boolean;
  };
  xp: {
    total: number;
    level: number;
    title: string;
    nextLevelXp: number | null;
  };
  week: {
    days: { date: string; studied: boolean; isToday: boolean }[];
    studiedCount: number;
    goal: number;
  };
  totals: {
    doneLessons: number;
    totalLessons: number;
    percent: number;
    totalTimeSec: number;
    totalSessions: number;
  };
  heatmap: HeatmapDay[];
  worlds: DashboardWorld[];
  activity: { totalLogins: number; lastLoginAt: string | null };
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ChatHistory {
  lessonId: string;
  messages: ChatMessage[];
}

export interface ServedQuestion {
  id: string;
  difficulty: QuizDifficulty;
  question: string;
  options: string[];
}

export interface QuizPayload {
  lessonId: string;
  passPercent: number;
  questions: ServedQuestion[];
}

export interface QuizResultItem {
  questionId: string;
  yourAnswerIndex: number;
  correctIndex: number;
  correct: boolean;
  explanation: string;
}

export interface QuizResult {
  lessonId: string;
  score: number;
  passPercent: number;
  passed: boolean;
  isFirstCompletion: boolean;
  xpEarned: number;
  correctCount: number;
  totalCount: number;
  perDifficulty: Record<string, [number, number]>;
  results: QuizResultItem[];
}
