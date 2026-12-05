import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  // API_PORT (y no PORT) para no chocar con herramientas que definen PORT para el front.
  API_PORT: z.coerce.number().default(3001),
  JWT_SECRET: z.string().min(8),
  WEB_ORIGIN: z.string().default('http://localhost:5173'),
});

export const env = schema.parse(process.env);
