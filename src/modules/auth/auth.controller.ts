import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import sendResponse from "../../utility/sendResponse";
import { validateLoginPayload, validateSignupPayload } from "../../utility/validation";
import { authService } from "./auth.service";

const signup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const payload = validateSignupPayload(req.body);
    const user = await authService.signupUserIntoDB(payload);

    sendResponse(res, {
      statusCode: StatusCodes.CREATED,
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const payload = validateLoginPayload(req.body);
    const result = await authService.loginUserIntoDB(payload);

    sendResponse(res, {
      statusCode: StatusCodes.OK,
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const authController = {
  signup,
  login,
};
