import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import { config } from "../../config/config.js";
import { pool } from "../../db/index.js";
import type { AuthUser } from "../../types/index.js";
import { AppError } from "../../utility/AppError.js";
import type { LoginPayload, SignupPayload } from "../../utility/validation.js";
import type { IPublicUser, IUserRow } from "./auth.interface.js";

const PUBLIC_USER_COLUMNS = "id, name, email, role, created_at, updated_at";

const toPublicUser = (user: IUserRow): IPublicUser => {
  const { password: _password, ...publicUser } = user;
  return publicUser;
};

const signupUserIntoDB = async (payload: SignupPayload): Promise<IPublicUser> => {
  const existingUser = await pool.query(`SELECT id FROM users WHERE email = $1`, [payload.email]);

  if (existingUser.rowCount && existingUser.rowCount > 0) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Email is already registered");
  }

  const hashedPassword = await bcrypt.hash(payload.password, config.bcrypt_salt_rounds);

  const result = await pool.query<IPublicUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PUBLIC_USER_COLUMNS}`,
    [payload.name, payload.email, hashedPassword, payload.role]
  );

  const user = result.rows[0];
  if (!user) {
    throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "Failed to create user");
  }

  return user;
};

const loginUserIntoDB = async (
  payload: LoginPayload
): Promise<{ token: string; user: IPublicUser }> => {
  const result = await pool.query<IUserRow>(`SELECT * FROM users WHERE email = $1`, [
    payload.email,
  ]);
  const user = result.rows[0];

  if (!user) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Invalid email or password");
  }

  const isPasswordMatched = await bcrypt.compare(payload.password, user.password);
  if (!isPasswordMatched) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Invalid email or password");
  }

  const jwtPayload: AuthUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const signOptions: SignOptions = {
    expiresIn: config.jwt_expires_in as SignOptions["expiresIn"],
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, signOptions);

  return {
    token,
    user: toPublicUser(user),
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};
