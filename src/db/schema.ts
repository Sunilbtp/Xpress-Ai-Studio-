import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const subscriptionPlans = pgTable('subscription_plans', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  audience: text('audience').notNull(),
  monthlyPriceUsd: integer('monthly_price_usd').notNull(),
  monthlyCredits: integer('monthly_credits').notNull(),
  renderMinutesLimit: integer('render_minutes_limit').notNull(),
  storageLimitGb: integer('storage_limit_gb').notNull(),
  maxVideoDurationMin: integer('max_video_duration_min').notNull(),
  maxResolution: text('max_resolution').notNull(),
  featuresJson: jsonb('features_json').$type<string[]>().notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  role: text('role').default('user').notNull(),
  planId: text('plan_id').default('free').notNull(),
  creditsBalance: integer('credits_balance').default(50).notNull(),
  renderMinutesUsed: doublePrecision('render_minutes_used').default(0).notNull(),
  renderMinutesLimit: integer('render_minutes_limit').default(15).notNull(),
  storageUsedBytes: bigint('storage_used_bytes', { mode: 'number' }).default(0).notNull(),
  storageLimitBytes: bigint('storage_limit_bytes', { mode: 'number' }).default(2147483648).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  type: text('type').notNull(),
  status: text('status').default('draft').notNull(),
  sourceMediaUrl: text('source_media_url'),
  outputMediaUrl: text('output_media_url'),
  thumbnailUrl: text('thumbnail_url'),
  durationSec: doublePrecision('duration_sec').default(0).notNull(),
  resolution: text('resolution').default('1080p').notNull(),
  metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const mediaAssets = pgTable('media_assets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  originalName: text('original_name').notNull(),
  storedPath: text('stored_path').notNull(),
  publicUrl: text('public_url').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
  durationSec: doublePrecision('duration_sec').default(0).notNull(),
  width: integer('width'),
  height: integer('height'),
  storageBackend: text('storage_backend').default('local').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const processingJobs = pgTable('processing_jobs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  jobType: text('job_type').notNull(),
  title: text('title').notNull(),
  status: text('status').default('queued').notNull(),
  progress: integer('progress').default(0).notNull(),
  stage: text('stage').default('Queued').notNull(),
  attempts: integer('attempts').default(0).notNull(),
  maxAttempts: integer('max_attempts').default(3).notNull(),
  creditsCost: integer('credits_cost').default(0).notNull(),
  payloadJson: jsonb('payload_json').$type<Record<string, unknown>>().default({}).notNull(),
  resultJson: jsonb('result_json').$type<Record<string, unknown>>().default({}).notNull(),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

export const characterVoices = pgTable('character_voices', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  gender: text('gender').notNull(),
  language: text('language').default('English').notNull(),
  prebuiltVoice: text('prebuilt_voice').default('Kore').notNull(),
  emotion: text('emotion').default('Natural').notNull(),
  stylePrompt: text('style_prompt').notNull(),
  isCloned: boolean('is_cloned').default(false).notNull(),
  consentVerified: boolean('consent_verified').default(false).notNull(),
  consentSignerName: text('consent_signer_name'),
  consentVerifiedAt: timestamp('consent_verified_at'),
  sampleAudioUrl: text('sample_audio_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export interface DubbingSpeaker {
  speakerId: string;
  characterName: string;
  gender: 'male' | 'female' | 'neutral';
  voiceName: string;
  emotion: string;
  stylePrompt: string;
  lineCount: number;
}

export interface DubbingDialogueLine {
  id: string;
  startSec: number;
  endSec: number;
  speakerId: string;
  characterName: string;
  originalText: string;
  translatedText: string;
  voiceName: string;
  emotion: string;
  audioUrl?: string;
}

export const dubbingSessions = pgTable('dubbing_sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  sourceAssetId: integer('source_asset_id').references(() => mediaAssets.id, { onDelete: 'set null' }),
  sourceLanguage: text('source_language').default('Auto-Detect').notNull(),
  targetLanguage: text('target_language').notNull(),
  pipelineStep: integer('pipeline_step').default(1).notNull(),
  speakersJson: jsonb('speakers_json').$type<DubbingSpeaker[]>().default([]).notNull(),
  dialoguesJson: jsonb('dialogues_json').$type<DubbingDialogueLine[]>().default([]).notNull(),
  subtitlesSrt: text('subtitles_srt'),
  dubbedVideoUrl: text('dubbed_video_url'),
  status: text('status').default('draft').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const videoParts = pgTable('video_parts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  sourceAssetId: integer('source_asset_id').references(() => mediaAssets.id, { onDelete: 'set null' }),
  partNumber: integer('part_number').notNull(),
  totalParts: integer('total_parts').notNull(),
  partLengthMin: integer('part_length_min').notNull(),
  startSec: doublePrecision('start_sec').notNull(),
  endSec: doublePrecision('end_sec').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  previousRecap: text('previous_recap'),
  outputUrl: text('output_url'),
  status: text('status').default('ready').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export interface ScriptScene {
  sceneNumber: number;
  heading: string;
  visualDescription: string;
  durationSec: number;
  cameraNote: string;
}

export interface ScriptDialogue {
  character: string;
  emotion: string;
  line: string;
}

export const scripts = pgTable('scripts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  sourceType: text('source_type').notNull(),
  title: text('title').notNull(),
  summary: text('summary'),
  scenesJson: jsonb('scenes_json').$type<ScriptScene[]>().default([]).notNull(),
  dialoguesJson: jsonb('dialogues_json').$type<ScriptDialogue[]>().default([]).notNull(),
  youtubeTitle: text('youtube_title'),
  youtubeDescription: text('youtube_description'),
  youtubeHashtags: jsonb('youtube_hashtags').$type<string[]>().default([]).notNull(),
  voiceAudioUrl: text('voice_audio_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const errorLogs = pgTable('error_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  source: text('source').notNull(),
  severity: text('severity').default('error').notNull(),
  message: text('message').notNull(),
  contextJson: jsonb('context_json').$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  mediaAssets: many(mediaAssets),
  processingJobs: many(processingJobs),
  characterVoices: many(characterVoices),
  dubbingSessions: many(dubbingSessions),
  videoParts: many(videoParts),
  scripts: many(scripts),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(users, { fields: [projects.userId], references: [users.id] }),
  mediaAssets: many(mediaAssets),
  processingJobs: many(processingJobs),
  dubbingSessions: many(dubbingSessions),
  videoParts: many(videoParts),
}));
