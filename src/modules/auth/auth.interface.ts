import type { UserRole } from "../../types/index.js";

export interface IUserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export type IPublicUser = Omit<IUserRow, "password">;
