import type { Request } from "express";
import { StatusCodes } from "http-status-codes";
import type { AuthUser } from "../types";
import { AppError } from "./AppError";

export const getAuthUser = (req: Request): AuthUser => {
  if (!req.user) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Unauthorized access");
  }
  return req.user;
};
