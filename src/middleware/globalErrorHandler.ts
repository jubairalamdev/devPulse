import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../utility/AppError.js";
import sendResponse from "../utility/sendResponse.js";

interface PgError {
  code?: string;
  detail?: string;
  constraint?: string;
}

interface HttpError {
  status?: number;
  statusCode?: number;
  expose?: boolean;
  message?: string;
}

const isPgError = (error: unknown): error is PgError =>
  typeof error === "object" && error !== null && "code" in error;

const isHttpError = (error: unknown): error is HttpError =>
  typeof error === "object" && error !== null && "status" in error;

export const globalErrorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (error instanceof AppError) {
    sendResponse(res, {
      statusCode: error.statusCode,
      success: false,
      message: error.message,
      errors: error.errors ?? null,
    });
    return;
  }

  if (isHttpError(error)) {
    const statusCode =
      typeof error.status === "number" ? error.status : error.statusCode;

    if (typeof statusCode === "number" && statusCode >= 400 && statusCode < 500) {
      sendResponse(res, {
        statusCode,
        success: false,
        message: statusCode === 400 ? "Invalid request payload" : error.message ?? "Bad request",
        errors: null,
      });
      return;
    }
  }

  if (isPgError(error)) {
    if (error.code === "23505") {
      sendResponse(res, {
        statusCode: StatusCodes.BAD_REQUEST,
        success: false,
        message: "Duplicate value violates a unique constraint",
        errors: error.detail ?? null,
      });
      return;
    }

    if (error.code === "23514") {
      sendResponse(res, {
        statusCode: StatusCodes.BAD_REQUEST,
        success: false,
        message: "Value violates a database constraint",
        errors: error.detail ?? null,
      });
      return;
    }
  }

  console.error("Unhandled error:", error);
  sendResponse(res, {
    statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
    success: false,
    message: "Internal Server Error",
    errors: null,
  });
};

export const notFoundHandler = (req: Request, res: Response): void => {
  sendResponse(res, {
    statusCode: StatusCodes.NOT_FOUND,
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    errors: null,
  });
};
