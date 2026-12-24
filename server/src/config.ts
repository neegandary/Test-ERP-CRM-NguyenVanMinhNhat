import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const environment = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  MONGODB_URI: z.string().startsWith('mongodb').default('mongodb://127.0.0.1:27018/orderdesk'),
});

export const config = environment.parse(process.env);
export const REPORT_TIMEZONE = 'Asia/Ho_Chi_Minh';
