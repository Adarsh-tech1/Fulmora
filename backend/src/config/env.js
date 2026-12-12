import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const backendDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
dotenv.config({ path: path.join(backendDirectory, ".env") });

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().url().default("mongodb://127.0.0.1:27017/fulmora"),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32)
    .default("development-only-secret-replace-this-before-use"),
  JWT_ACCESS_TTL: z.string().default("15m"),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(14),
  FRONTEND_ORIGIN: z.string().default("http://localhost:5173"),
  COOKIE_SECURE: z.string().default("false"),
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
});
const parsed = schema.safeParse(process.env);
if (!parsed.success)
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
const config = parsed.data;
if (config.NODE_ENV !== "test" && !process.env.JWT_ACCESS_SECRET) {
  throw new Error(
    "Missing backend environment configuration. Copy backend/.env.example to backend/.env and set JWT_ACCESS_SECRET.",
  );
}
if (config.NODE_ENV === "production" && config.JWT_ACCESS_SECRET === "development-only-secret-replace-this-before-use") {
  throw new Error(
    "JWT_ACCESS_SECRET must be set to a unique secret of at least 32 characters in production.",
  );
}

export const env = {
  ...config,
  cookieSecure: config.COOKIE_SECURE === "true",
  cookieSameSite: config.COOKIE_SAMESITE,
};
