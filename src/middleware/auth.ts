import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import jwt from "jsonwebtoken";
import { config } from "../config/config.js";
import { pool } from "../db/index.js";
import type { AuthUser, UserRole } from "../types/index.js";
import { AppError } from "../utility/AppError.js";
import { setAuthUser } from "../utility/requestUser.js";

const extractToken = (authorization: string | undefined): string | null => {
  if (!authorization) return null;

  const trimmed = authorization.trim();
  if (!trimmed) return null;

  const [scheme, token] = trimmed.split(" ");
  if (token && scheme?.toLowerCase() === "bearer") {
    return token.trim();
  }

  return trimmed;
};

const auth = (...roles: UserRole[]) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractToken(req.headers.authorization);

      if (!token) {
        throw new AppError(StatusCodes.UNAUTHORIZED, "Unauthorized access: token is missing");
      }

      let decoded: AuthUser;
      try {
        decoded = jwt.verify(token, config.jwt_secret) as unknown as AuthUser;
      } catch {
        throw new AppError(StatusCodes.UNAUTHORIZED, "Unauthorized access: token is invalid or expired");
      }

      const result = await pool.query<{ id: number; role: UserRole }>(
        `SELECT id, role FROM users WHERE id = $1`,
        [decoded.id]
      );
      const user = result.rows[0];

      if (!user) {
        throw new AppError(StatusCodes.UNAUTHORIZED, "Unauthorized access: user no longer exists");
      }

      if (roles.length > 0 && !roles.includes(user.role)) {
        throw new AppError(
          StatusCodes.FORBIDDEN,
          "Forbidden: you do not have permission to perform this action"
        );
      }

      setAuthUser(req, { ...decoded, role: user.role });
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;
