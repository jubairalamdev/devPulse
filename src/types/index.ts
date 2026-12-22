export const USER_ROLE = {
  contributor: "contributor",
  maintainer: "maintainer",
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export const ISSUE_TYPE = {
  bug: "bug",
  feature_request: "feature_request",
} as const;

export type IssueType = (typeof ISSUE_TYPE)[keyof typeof ISSUE_TYPE];

export const ISSUE_STATUS = {
  open: "open",
  in_progress: "in_progress",
  resolved: "resolved",
} as const;

export type IssueStatus = (typeof ISSUE_STATUS)[keyof typeof ISSUE_STATUS];

export const ISSUE_SORT = {
  newest: "newest",
  oldest: "oldest",
} as const;

export type IssueSort = (typeof ISSUE_SORT)[keyof typeof ISSUE_SORT];

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}
