import type { Request } from "express";
import { StatusCodes } from "http-status-codes";
import type { AuthUser } from "../types/index.js";
import { AppError } from "./AppError.js";

export type RequestWithUser = Request & { user?: AuthUser };

export const setAuthUser = (req: Request, user: AuthUser): void => {
  (req as RequestWithUser).user = user;
};

export const getAuthUser = (req: Request): AuthUser => {
  const user = (req as RequestWithUser).user;
  if (!user) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Unauthorized access");
  }
  return user;
};
