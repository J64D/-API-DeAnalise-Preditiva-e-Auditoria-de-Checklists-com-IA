import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().default('llama3-8b-8192'),
  DATABASE_URL: z.string().url().optional(),
  JWT_SECRET: z.string().min(16).default('dev-secret-troque-em-producao-123456'),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(8).optional(),
  ALLOWED_ORIGINS: z.string().default('http://localhost:4173,http://localhost:5173'),
  API_TOKEN: z.string().optional(),
});

export const env = envSchema.parse(process.env);

if (!env.GROQ_API_KEY) {
  console.warn(JSON.stringify({ level: 'warn', msg: 'GROQ_API_KEY não definida; análises usarão o fallback local' }));
}
