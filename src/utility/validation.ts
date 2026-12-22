import { StatusCodes } from "http-status-codes";
import {
  ISSUE_SORT,
  ISSUE_STATUS,
  ISSUE_TYPE,
  USER_ROLE,
  type IssueSort,
  type IssueStatus,
  type IssueType,
  type UserRole,
} from "../types/index.js";
import { AppError } from "./AppError.js";

type ValidationErrors = Record<string, string>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asTrimmedString = (value: unknown): string | null =>
  typeof value === "string" ? value.trim() : null;

const isProvided = (value: unknown): boolean => value !== undefined && value !== null;

const failIfInvalid = (errors: ValidationErrors): void => {
  if (Object.keys(errors).length > 0) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Validation failed", errors);
  }
};

const requireBodyObject = (body: unknown): Record<string, unknown> => {
  if (!isRecord(body)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Validation failed", {
      body: "Request body must be a JSON object",
    });
  }
  return body;
};

const validateEmail = (value: unknown, errors: ValidationErrors): string | null => {
  const email = asTrimmedString(value)?.toLowerCase() ?? null;

  if (!email) {
    errors.email = "Email is required";
    return null;
  }
  if (email.length > 255) {
    errors.email = "Email must be at most 255 characters";
    return null;
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Email must be a valid email address";
    return null;
  }

  return email;
};

const isIssueType = (value: string): value is IssueType =>
  value === ISSUE_TYPE.bug || value === ISSUE_TYPE.feature_request;

const isIssueStatus = (value: string): value is IssueStatus =>
  value === ISSUE_STATUS.open ||
  value === ISSUE_STATUS.in_progress ||
  value === ISSUE_STATUS.resolved;

/* ---------------------------------------------------------------- Auth ---- */

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export const validateSignupPayload = (body: unknown): SignupPayload => {
  const data = requireBodyObject(body);
  const errors: ValidationErrors = {};

  const name = asTrimmedString(data.name);
  const email = validateEmail(data.email, errors);
  const password = typeof data.password === "string" ? data.password : null;
  const role = isProvided(data.role) ? asTrimmedString(data.role) : USER_ROLE.contributor;

  if (!name) {
    errors.name = "Name is required";
  } else if (name.length > 100) {
    errors.name = "Name must be at most 100 characters";
  }

  if (!password) {
    errors.password = "Password is required";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  } else if (password.length > 72) {
    errors.password = "Password must be at most 72 characters";
  }

  if (role !== USER_ROLE.contributor && role !== USER_ROLE.maintainer) {
    errors.role = "Role must be either contributor or maintainer";
  }

  failIfInvalid(errors);

  return {
    name: name as string,
    email: email as string,
    password: password as string,
    role: role as UserRole,
  };
};

export interface LoginPayload {
  email: string;
  password: string;
}

export const validateLoginPayload = (body: unknown): LoginPayload => {
  const data = requireBodyObject(body);
  const errors: ValidationErrors = {};

  const email = validateEmail(data.email, errors);
  const password = typeof data.password === "string" ? data.password : null;

  if (!password) {
    errors.password = "Password is required";
  }

  failIfInvalid(errors);

  return {
    email: email as string,
    password: password as string,
  };
};

/* -------------------------------------------------------------- Issues ---- */

export interface CreateIssuePayload {
  title: string;
  description: string;
  type: IssueType;
}

export const validateCreateIssuePayload = (body: unknown): CreateIssuePayload => {
  const data = requireBodyObject(body);
  const errors: ValidationErrors = {};

  const title = asTrimmedString(data.title)?.replace(/\s+/g, " ") ?? null;
  const description = asTrimmedString(data.description);
  const type = asTrimmedString(data.type);

  if (!title) {
    errors.title = "Title is required";
  } else if (title.length > 150) {
    errors.title = "Title must be at most 150 characters";
  }

  if (!description) {
    errors.description = "Description is required";
  } else if (description.length < 20) {
    errors.description = "Description must be at least 20 characters";
  }

  if (!type) {
    errors.type = "Type is required";
  } else if (!isIssueType(type)) {
    errors.type = "Type must be either bug or feature_request";
  }

  failIfInvalid(errors);

  return {
    title: title as string,
    description: description as string,
    type: type as IssueType,
  };
};

export interface UpdateIssuePayload {
  title?: string;
  description?: string;
  type?: IssueType;
  status?: IssueStatus;
}

export const validateUpdateIssuePayload = (body: unknown): UpdateIssuePayload => {
  const data = requireBodyObject(body);
  const errors: ValidationErrors = {};
  const payload: UpdateIssuePayload = {};

  const hasTitle = Object.prototype.hasOwnProperty.call(data, "title");
  const hasDescription = Object.prototype.hasOwnProperty.call(data, "description");
  const hasType = Object.prototype.hasOwnProperty.call(data, "type");
  const hasStatus = Object.prototype.hasOwnProperty.call(data, "status");

  if (hasTitle) {
    const title = asTrimmedString(data.title)?.replace(/\s+/g, " ") ?? null;
    if (!title) {
      errors.title = "Title must not be empty";
    } else if (title.length > 150) {
      errors.title = "Title must be at most 150 characters";
    } else {
      payload.title = title;
    }
  }

  if (hasDescription) {
    const description = asTrimmedString(data.description);
    if (!description) {
      errors.description = "Description must not be empty";
    } else if (description.length < 20) {
      errors.description = "Description must be at least 20 characters";
    } else {
      payload.description = description;
    }
  }

  if (hasType) {
    const type = asTrimmedString(data.type);
    if (!type || !isIssueType(type)) {
      errors.type = "Type must be either bug or feature_request";
    } else {
      payload.type = type;
    }
  }

  if (hasStatus) {
    const status = asTrimmedString(data.status);
    if (!status || !isIssueStatus(status)) {
      errors.status = "Status must be one of: open, in_progress, resolved";
    } else {
      payload.status = status;
    }
  }

  if (!hasTitle && !hasDescription && !hasType && !hasStatus) {
    errors.body = "At least one of title, description, type or status must be provided";
  }

  failIfInvalid(errors);

  return payload;
};

export interface IssueQuery {
  sort: IssueSort;
  type?: IssueType;
  status?: IssueStatus;
}

const parseQueryParam = (
  value: unknown,
  field: string,
  errors: ValidationErrors
): string | null => {
  if (!isProvided(value)) return null;
  if (typeof value !== "string") {
    errors[field] = `${field} must be a single string value`;
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    errors[field] = `${field} must not be empty`;
    return null;
  }
  return trimmed;
};

export const validateIssueQuery = (query: unknown): IssueQuery => {
  const source = isRecord(query) ? query : {};
  const errors: ValidationErrors = {};

  const rawSort = parseQueryParam(source.sort, "sort", errors);
  const rawType = parseQueryParam(source.type, "type", errors);
  const rawStatus = parseQueryParam(source.status, "status", errors);

  const sort = rawSort ?? ISSUE_SORT.newest;

  if (rawSort !== null && rawSort !== ISSUE_SORT.newest && rawSort !== ISSUE_SORT.oldest) {
    errors.sort = "Sort must be either newest or oldest";
  }

  if (rawType !== null && !isIssueType(rawType)) {
    errors.type = "Type must be either bug or feature_request";
  }

  if (rawStatus !== null && !isIssueStatus(rawStatus)) {
    errors.status = "Status must be one of: open, in_progress, resolved";
  }

  failIfInvalid(errors);

  return {
    sort: sort as IssueSort,
    ...(rawType !== null ? { type: rawType as IssueType } : {}),
    ...(rawStatus !== null ? { status: rawStatus as IssueStatus } : {}),
  };
};

/* --------------------------------------------------------------- Common --- */

export const parseIdParam = (raw: unknown, resource = "resource"): number => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(StatusCodes.BAD_REQUEST, `Invalid ${resource} id`);
  }
  return id;
};
