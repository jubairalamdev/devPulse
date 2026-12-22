import type { Request, Response } from "express";
import app from "../src/app.js";
import { initDB } from "../src/db/index.js";

let isDatabaseReady = false;

const ensureDatabase = async (): Promise<void> => {
  if (!isDatabaseReady) {
    await initDB();
    isDatabaseReady = true;
  }
};

export default async function handler(req: Request, res: Response): Promise<void> {
  await ensureDatabase();
  app(req, res);
}
