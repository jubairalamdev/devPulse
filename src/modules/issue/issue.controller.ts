import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { getAuthUser } from "../../utility/requestUser.js";
import sendResponse from "../../utility/sendResponse.js";
import {
  parseIdParam,
  validateCreateIssuePayload,
  validateIssueQuery,
  validateUpdateIssuePayload,
} from "../../utility/validation.js";
import { issueService } from "./issue.service.js";

const createIssue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = getAuthUser(req);
    const payload = validateCreateIssuePayload(req.body);
    const issue = await issueService.createIssueIntoDB(payload, user.id);

    sendResponse(res, {
      statusCode: StatusCodes.CREATED,
      success: true,
      message: "Issue created successfully",
      data: issue,
    });
  } catch (error) {
    next(error);
  }
};

const getAllIssues = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = validateIssueQuery(req.query);
    const issues = await issueService.getAllIssuesFromDB(query);

    sendResponse(res, {
      statusCode: StatusCodes.OK,
      success: true,
      message: "Issues retrived successfully",
      data: issues,
    });
  } catch (error) {
    next(error);
  }
};

const getSingleIssue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = parseIdParam(req.params.id, "issue");
    const issue = await issueService.getSingleIssueFromDB(id);

    sendResponse(res, {
      statusCode: StatusCodes.OK,
      success: true,
      message: "Issue retrived successfully",
      data: issue,
    });
  } catch (error) {
    next(error);
  }
};

const updateIssue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = getAuthUser(req);
    const id = parseIdParam(req.params.id, "issue");
    const payload = validateUpdateIssuePayload(req.body);
    const issue = await issueService.updateIssueIntoDB(id, payload, user);

    sendResponse(res, {
      statusCode: StatusCodes.OK,
      success: true,
      message: "Issue updated successfully",
      data: issue,
    });
  } catch (error) {
    next(error);
  }
};

const deleteIssue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    getAuthUser(req);
    const id = parseIdParam(req.params.id, "issue");
    await issueService.deleteIssueFromDB(id);

    sendResponse(res, {
      statusCode: StatusCodes.OK,
      success: true,
      message: "Issue deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const issueController = {
  createIssue,
  getAllIssues,
  getSingleIssue,
  updateIssue,
  deleteIssue,
};
