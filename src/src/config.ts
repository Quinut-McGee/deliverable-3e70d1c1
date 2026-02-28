import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const configSchema = z.object({
  nodeUrl: z.string().url().min(1),
});

export type Config = z.infer<typeof configSchema>;

const config = configSchema.parse({
  nodeUrl: process.env.NEAR_RPC_URL,
});

export default config;
