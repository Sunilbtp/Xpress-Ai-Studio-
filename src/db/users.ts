import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { characterVoices, subscriptionPlans, users } from './schema.ts';

export const DEFAULT_PLANS = [
  {
    id: 'free',
    name: 'Free',
    audience: 'For testing workflows & short clips',
    monthlyPriceUsd: 0,
    monthlyCredits: 50,
    renderMinutesLimit: 15,
    storageLimitGb: 2,
    maxVideoDurationMin: 5,
    maxResolution: '720p',
    featuresJson: [
      '50 AI credits / month',
      '15 rendering minutes / month',
      '2 GB project storage',
      '720p exports & SRT subtitles',
      'Text-to-Speech & Speech-to-Text',
    ],
  },
  {
    id: 'basic',
    name: 'Basic',
    audience: 'For solo creators & daily shorts',
    monthlyPriceUsd: 19,
    monthlyCredits: 300,
    renderMinutesLimit: 90,
    storageLimitGb: 25,
    maxVideoDurationMin: 15,
    maxResolution: '1080p',
    featuresJson: [
      '300 AI credits / month',
      '90 rendering minutes / month',
      '25 GB project storage',
      '1080p exports & Auto Video Parts (1–5 min)',
      'Multi-language dubbing (up to 3 speakers)',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    audience: 'For active channels & dubbing studios',
    monthlyPriceUsd: 49,
    monthlyCredits: 1200,
    renderMinutesLimit: 360,
    storageLimitGb: 150,
    maxVideoDurationMin: 60,
    maxResolution: '4K',
    featuresJson: [
      '1,200 AI credits / month',
      '360 rendering minutes / month',
      '150 GB project storage',
      '60-min video splitting (1, 3, 5, 10, 15 min)',
      'Full Movie Dubbing & Character Voice Manager',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    audience: 'For media houses & post-production teams',
    monthlyPriceUsd: 129,
    monthlyCredits: 4000,
    renderMinutesLimit: 1200,
    storageLimitGb: 500,
    maxVideoDurationMin: 60,
    maxResolution: '4K',
    featuresJson: [
      '4,000 AI credits / month',
      '1,200 rendering minutes / month',
      '500 GB project storage',
      'Priority queue & AI Video Generator (4K)',
      'Consent-verified custom voice profiles',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    audience: 'For broadcasters & custom infrastructure',
    monthlyPriceUsd: 399,
    monthlyCredits: 15000,
    renderMinutesLimit: 5000,
    storageLimitGb: 2000,
    maxVideoDurationMin: 60,
    maxResolution: '4K',
    featuresJson: [
      '15,000 AI credits / month (expandable)',
      '5,000 rendering minutes / month',
      '2 TB dedicated S3-compatible storage',
      'Dedicated worker pool & audit logs',
      'Custom SLA & admin team governance',
    ],
  },
];

const DEFAULT_CHARACTER_VOICES = [
  {
    name: 'Elena Vance (Lead Narrator)',
    gender: 'female',
    language: 'English',
    prebuiltVoice: 'Kore',
    emotion: 'Confident',
    stylePrompt: 'Warm, articulate documentary narrator with crisp pacing and composed authority.',
  },
  {
    name: 'Marcus Cole (Action Lead)',
    gender: 'male',
    language: 'English',
    prebuiltVoice: 'Fenrir',
    emotion: 'Dramatic',
    stylePrompt: 'Deep cinematic baritone with measured tension and clear film dialogue delivery.',
  },
  {
    name: 'Sora Takahashi (Dialogue Partner)',
    gender: 'female',
    language: 'Japanese',
    prebuiltVoice: 'Zephyr',
    emotion: 'Expressive',
    stylePrompt: 'Natural conversational cadence with subtle emotional nuance for drama dubbing.',
  },
  {
    name: 'Julian Mercer (Host & Explainer)',
    gender: 'male',
    language: 'English',
    prebuiltVoice: 'Puck',
    emotion: 'Upbeat',
    stylePrompt: 'Bright, energetic studio presenter ideal for YouTube explainers and trailers.',
  },
  {
    name: 'Vikram Dev (Documentary Voice)',
    gender: 'male',
    language: 'Hindi',
    prebuiltVoice: 'Charon',
    emotion: 'Calm',
    stylePrompt: 'Grounded, resonant storyteller suited for biographical films and historical recaps.',
  },
];

let plansSeeded = false;

export async function ensureDefaultPlans() {
  if (plansSeeded) return;
  try {
    for (const plan of DEFAULT_PLANS) {
      await db
        .insert(subscriptionPlans)
        .values(plan)
        .onConflictDoNothing({ target: subscriptionPlans.id });
    }
    plansSeeded = true;
  } catch (error) {
    console.error('Failed to seed subscription plans:', error);
    throw new Error('Database initialization failed. Please try again later.', { cause: error });
  }
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
  photoUrl?: string | null,
) {
  try {
    await ensureDefaultPlans();
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({
          email,
          displayName: displayName ?? existing[0].displayName,
          photoUrl: photoUrl ?? existing[0].photoUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    const totalUsers = await db.select({ value: count() }).from(users);
    const adminEmail = (process.env['ADMIN_EMAIL'] || 'solankivikas592@gmail.com').toLowerCase();
    const isAdmin =
      email.toLowerCase() === adminEmail || Number(totalUsers[0]?.value ?? 0) === 0;

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? email.split('@')[0],
        photoUrl: photoUrl ?? null,
        role: isAdmin ? 'admin' : 'user',
        planId: isAdmin ? 'pro' : 'free',
        creditsBalance: isAdmin ? 1200 : 50,
        renderMinutesLimit: isAdmin ? 360 : 15,
        storageLimitBytes: isAdmin ? 150 * 1024 * 1024 * 1024 : 2 * 1024 * 1024 * 1024,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    const createdUser = result[0];
    if (createdUser) {
      const existingVoices = await db
        .select({ value: count() })
        .from(characterVoices)
        .where(eq(characterVoices.userId, createdUser.id));
      if (Number(existingVoices[0]?.value ?? 0) === 0) {
        await db.insert(characterVoices).values(
          DEFAULT_CHARACTER_VOICES.map((v) => ({
            ...v,
            userId: createdUser.id,
          })),
        );
      }
    }
    return createdUser;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deductCredits(userId: number, amount: number): Promise<boolean> {
  if (amount <= 0) return true;
  try {
    const found = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!found.length) return false;
    if (found[0].creditsBalance < amount) return false;
    await db
      .update(users)
      .set({
        creditsBalance: found[0].creditsBalance - amount,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
    return true;
  } catch (error) {
    console.error('Credit deduction failed:', error);
    throw new Error('Failed to update credits balance.', { cause: error });
  }
}
