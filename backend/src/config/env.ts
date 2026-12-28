import { z } from 'zod';

const envSchema = z.object({
  SARVAM_API_KEY: z
    .string({ error: 'is missing: copy .env.example to .env and add your key' })
    .trim()
    .min(1, 'is empty: add your key to backend/.env'),
  SARVAM_BASE_URL: z.url().default('https://api.sarvam.ai'),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/wecode'),
  PORT: z.coerce.number().int().positive().default(4000),
  VISITOR_HOURLY_LIMIT: z.coerce.number().int().positive().default(2000),
  DAILY_LIMIT: z.coerce.number().int().positive().default(20_000),
  TUTOR_VOICE_ID: z
    .string()
    .trim()
    .transform((id) => id || undefined)
    .optional(),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
});

export type Env = z.infer<typeof envSchema>;

/** Stops the app at boot with a readable message when a setting is wrong. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (result.success) return result.data;
  const problems = result.error.issues.map(
    (issue) => `  ${issue.path.join('.')} ${issue.message}`,
  );
  throw new Error(`Invalid environment:\n${problems.join('\n')}`);
}
