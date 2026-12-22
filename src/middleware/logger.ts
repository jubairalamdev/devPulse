import fs from "fs";
import type { NextFunction, Request, Response } from "express";

export const logger = (req: Request, _res: Response, next: NextFunction): void => {
  const log = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl}\n`;
  fs.appendFile("logger.txt", log, (error) => {
    if (error) console.error("Failed to write request log:", error);
  });
  next();
};
