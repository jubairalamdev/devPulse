import { StatusCodes } from "http-status-codes";
import { pool } from "../../db/index.js";
import { ISSUE_STATUS, USER_ROLE, type AuthUser } from "../../types/index.js";
import { AppError } from "../../utility/AppError.js";
import type {
  CreateIssuePayload,
  IssueQuery,
  UpdateIssuePayload,
} from "../../utility/validation.js";
import type { IIssueRow, IIssueWithReporter, IReporter } from "./issue.interface.js";

const attachReporters = async (issues: IIssueRow[]): Promise<IIssueWithReporter[]> => {
  if (issues.length === 0) return [];

  const reporterIds = [...new Set(issues.map((issue) => issue.reporter_id))];

  const reportersResult = await pool.query<IReporter>(
    `SELECT id, name, role FROM users WHERE id = ANY($1::int[])`,
    [reporterIds]
  );

  const reportersById = new Map<number, IReporter>(
    reportersResult.rows.map((reporter) => [reporter.id, reporter])
  );

  return issues.map(({ reporter_id, ...issue }) => ({
    ...issue,
    reporter: reportersById.get(reporter_id) ?? null,
  }));
};

const createIssueIntoDB = async (
  payload: CreateIssuePayload,
  reporterId: number
): Promise<IIssueRow> => {
  const result = await pool.query<IIssueRow>(
    `INSERT INTO issues (title, description, type, reporter_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [payload.title, payload.description, payload.type, reporterId]
  );

  const issue = result.rows[0];
  if (!issue) {
    throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "Failed to create issue");
  }

  return issue;
};

const getAllIssuesFromDB = async (query: IssueQuery): Promise<IIssueWithReporter[]> => {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (query.type) {
    values.push(query.type);
    conditions.push(`type = $${values.length}`);
  }

  if (query.status) {
    values.push(query.status);
    conditions.push(`status = $${values.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const sortDirection = query.sort === "oldest" ? "ASC" : "DESC";

  const result = await pool.query<IIssueRow>(
    `SELECT * FROM issues
     ${whereClause}
     ORDER BY created_at ${sortDirection}, id ${sortDirection}`,
    values
  );

  return attachReporters(result.rows);
};

const getSingleIssueFromDB = async (id: number): Promise<IIssueWithReporter> => {
  const result = await pool.query<IIssueRow>(`SELECT * FROM issues WHERE id = $1`, [id]);
  const issue = result.rows[0];

  if (!issue) {
    throw new AppError(StatusCodes.NOT_FOUND, "Issue not found");
  }

  const [issueWithReporter] = await attachReporters([issue]);
  if (!issueWithReporter) {
    throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "Failed to retrieve issue");
  }

  return issueWithReporter;
};

const updateIssueIntoDB = async (
  id: number,
  payload: UpdateIssuePayload,
  actor: AuthUser
): Promise<IIssueRow> => {
  const existingResult = await pool.query<IIssueRow>(`SELECT * FROM issues WHERE id = $1`, [id]);
  const existingIssue = existingResult.rows[0];

  if (!existingIssue) {
    throw new AppError(StatusCodes.NOT_FOUND, "Issue not found");
  }

  if (actor.role !== USER_ROLE.maintainer) {
    if (existingIssue.reporter_id !== actor.id) {
      throw new AppError(StatusCodes.FORBIDDEN, "You can only update your own issues");
    }

    if (existingIssue.status !== ISSUE_STATUS.open) {
      throw new AppError(
        StatusCodes.CONFLICT,
        "Only open issues can be updated by contributors"
      );
    }

    if (payload.status !== undefined) {
      throw new AppError(StatusCodes.FORBIDDEN, "Only maintainers can change the issue status");
    }
  }

  const result = await pool.query<IIssueRow>(
    `UPDATE issues
     SET title = COALESCE($1, title),
         description = COALESCE($2, description),
         type = COALESCE($3, type),
         status = COALESCE($4, status),
         updated_at = NOW()
     WHERE id = $5
     RETURNING *`,
    [
      payload.title ?? null,
      payload.description ?? null,
      payload.type ?? null,
      payload.status ?? null,
      id,
    ]
  );

  const updatedIssue = result.rows[0];
  if (!updatedIssue) {
    throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "Failed to update issue");
  }

  return updatedIssue;
};

const deleteIssueFromDB = async (id: number): Promise<void> => {
  const result = await pool.query(`DELETE FROM issues WHERE id = $1`, [id]);

  if (!result.rowCount || result.rowCount === 0) {
    throw new AppError(StatusCodes.NOT_FOUND, "Issue not found");
  }
};

export const issueService = {
  createIssueIntoDB,
  getAllIssuesFromDB,
  getSingleIssueFromDB,
  updateIssueIntoDB,
  deleteIssueFromDB,
};
