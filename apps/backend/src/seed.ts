/**
 * Idempotent seed: ensures Nobel's own account and the superadmin account exist.
 * Run: pnpm --filter backend seed
 * Env: SEED_USER_NAME, SEED_USER_EMAIL, SEED_USER_PASSWORD,
 *      SEED_USER_YEARS_EXPERIENCE, SEED_USER_BACKGROUND,
 *      SEED_SUPERADMIN_NAME, SEED_SUPERADMIN_EMAIL, SEED_SUPERADMIN_PASSWORD
 * (all from root .env)
 */
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { AppModule } from './app.module';
import { User, UserDocument } from './users/schemas/user.schema';
import { Streak, StreakDocument } from './progress/schemas/streak.schema';
import { Track } from './curriculum/curriculum.types';

const ALL_TRACKS: Track[] = [
  'system-design',
  'docker',
  'ai-mastery',
  'dsa',
  'devops',
];

async function upsertUser(
  userModel: Model<UserDocument>,
  data: {
    name: string;
    email: string;
    password: string;
    role: 'user' | 'superadmin';
    allowedTracks: Track[];
    yearsOfExperience?: number;
    background?: string;
  },
) {
  const email = data.email.toLowerCase();
  const passwordHash = await bcrypt.hash(data.password, 10);
  const existing = await userModel.findOne({ email }).exec();

  if (existing) {
    existing.set({
      name: data.name,
      passwordHash,
      role: data.role,
      allowedTracks: data.allowedTracks,
      yearsOfExperience: data.yearsOfExperience,
      background: data.background,
    });
    await existing.save();
    console.log(`✅ Updated existing user: ${email} (${data.role})`);
    return existing;
  }

  const created = await userModel.create({
    name: data.name,
    email,
    passwordHash,
    isActive: true,
    role: data.role,
    allowedTracks: data.allowedTracks,
    yearsOfExperience: data.yearsOfExperience,
    background: data.background,
  });
  console.log(`✅ Created user: ${email} (${data.role})`);
  return created;
}

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  const configService = app.get(ConfigService);
  const userModel = app.get<Model<UserDocument>>(getModelToken(User.name));
  const streakModel = app.get<Model<StreakDocument>>(
    getModelToken(Streak.name),
  );

  const userPassword = configService.get<string>('SEED_USER_PASSWORD');
  const superadminPassword = configService.get<string>(
    'SEED_SUPERADMIN_PASSWORD',
  );

  if (!userPassword) {
    console.error('❌ SEED_USER_PASSWORD is not set in the root .env file.');
    await app.close();
    process.exit(1);
  }
  if (!superadminPassword) {
    console.error(
      '❌ SEED_SUPERADMIN_PASSWORD is not set in the root .env file.',
    );
    await app.close();
    process.exit(1);
  }

  // Nobel's own account: full access to every track, since he built and studies this himself.
  const nobel = await upsertUser(userModel, {
    name: configService.get<string>('SEED_USER_NAME', 'Nobel'),
    email: configService.get<string>(
      'SEED_USER_EMAIL',
      'nobel@memberlounge.app',
    ),
    password: userPassword,
    role: 'user',
    allowedTracks: ALL_TRACKS,
    yearsOfExperience: configService.get<number>(
      'SEED_USER_YEARS_EXPERIENCE',
      5,
    ),
    background: configService.get<string>(
      'SEED_USER_BACKGROUND',
      'MERN developer',
    ),
  });

  // Superadmin: approves per-course access for everyone else from the admin dashboard.
  await upsertUser(userModel, {
    name: configService.get<string>('SEED_SUPERADMIN_NAME', 'Superadmin'),
    email: configService.get<string>(
      'SEED_SUPERADMIN_EMAIL',
      'habiburnobel+superadmin@gmail.com',
    ),
    password: superadminPassword,
    role: 'superadmin',
    allowedTracks: ALL_TRACKS,
  });

  // One-time backfill: the old single-user streak doc (key: 'me') becomes Nobel's own streak.
  const legacyStreak = await streakModel.db
    .collection('streaks')
    .findOne({ key: 'me' });
  if (legacyStreak) {
    await streakModel.db
      .collection('streaks')
      .updateOne(
        { _id: legacyStreak._id },
        { $set: { userId: String(nobel._id) }, $unset: { key: '' } },
      );
    console.log("✅ Backfilled legacy streak doc onto Nobel's account");
  }

  await app.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
