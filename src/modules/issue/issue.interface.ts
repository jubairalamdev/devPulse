import type { IssueStatus, IssueType, UserRole } from "../../types/index.js";

export interface IIssueRow {
  id: number;
  title: string;
  description: string;
  type: IssueType;
  status: IssueStatus;
  reporter_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface IReporter {
  id: number;
  name: string;
  role: UserRole;
}

export interface IIssueWithReporter extends Omit<IIssueRow, "reporter_id"> {
  reporter: IReporter | null;
}
