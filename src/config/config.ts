import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
  quiet: true,
});

const getEnv = (key: string, fallback?: string): string => {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

const parseSaltRounds = (): number => {
  const rounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);
  if (!Number.isInteger(rounds) || rounds < 8 || rounds > 12) {
    return 10;
  }
  return rounds;
};

export const config = {
  node_env: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 5000),
  connection_string: getEnv("CONNECTION_STRING"),
  jwt_secret: getEnv("JWT_SECRET"),
  jwt_expires_in: process.env.JWT_EXPIRES_IN ?? "7d",
  bcrypt_salt_rounds: parseSaltRounds(),
  cors_origin: process.env.CORS_ORIGIN ?? "*",
};
