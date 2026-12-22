# DevPulse

**Internal Tech Issue & Feature Tracker API** — a collaborative REST API for software teams to report bugs, suggest features, and coordinate resolutions.

- **Live URL:** https://devpulse-jubair.vercel.app
- **Repository:** https://github.com/jubairalamdev/devPulse

---

## ✨ Features

- User registration and login with JWT authentication
- Passwords hashed with bcrypt (10 salt rounds), never returned in responses
- Role-based access control: `contributor` and `maintainer`
- Create bug reports and feature requests
- Public issue listing with sorting (`newest` / `oldest`) and filtering (`type`, `status`)
- Public single-issue view including nested `reporter` details (fetched without SQL JOINs)
- Partial issue updates (`PATCH`) with role-aware permissions
- Maintainer-only issue deletion
- Centralized request validation and error handling
- Request logging middleware
- Configurable CORS
- Deployable to Vercel with a bundled build (`tsup`)

## 🛠️ Tech Stack

| Technology | Usage |
| --- | --- |
| Node.js (LTS) | Runtime (ESM) |
| TypeScript (strict) | Language |
| Express.js 5 | Modular router architecture |
| PostgreSQL + `pg` | Raw SQL with `pool.query()`, no ORM/query builder |
| `bcrypt` | Password hashing (salt rounds 8–12) |
| `jsonwebtoken` | JWT generation & verification |
| `dotenv`, `cors` | Configuration and CORS |
| `tsx`, `tsup` | Dev runner and production bundler |
| Vercel | Deployment |

## 📁 Project Structure

```text
api/index.ts                   # Vercel serverless entrypoint (mounts the Express app)
src/
├── server.ts                  # entry: initDB() + app.listen()
├── app.ts                     # middleware + route mounting + error handlers
├── config/config.ts           # dotenv + typed environment config
├── db/index.ts                # pg Pool + initDB() (CREATE TABLE IF NOT EXISTS)
├── middleware/
│   ├── auth.ts                # JWT + role guard (auth(...roles))
│   ├── globalErrorHandler.ts  # app error handler + 404 handler
│   ├── logger.ts              # request logging to logger.txt
├── modules/
│   ├── auth/                  # signup, login
│   │   ├── auth.route.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   └── auth.interface.ts
│   └── issue/                 # create, list, get, update, delete issues
│       ├── issue.route.ts
│       ├── issue.controller.ts
│       ├── issue.service.ts
│       └── issue.interface.ts
├── types/index.ts             # role/status/type constants + shared types
└── utility/
    ├── AppError.ts            # HTTP-aware error class
    ├── sendResponse.ts        # standardized response helper
    ├── requestUser.ts         # typed setter/getter for the authenticated user on requests
    └── validation.ts          # request body/query validators
```

## 🚀 Getting Started

### Prerequisites

- Node.js 24+ (LTS)
- A PostgreSQL database (NeonDB, Supabase, or ElephantSQL)

### Installation

```bash
git clone https://github.com/jubairalamdev/devPulse.git
cd devPulse
npm install
cp .env.example .env    # fill in your values
npm run dev
```

Tables (`users`, `issues`) are created automatically on startup via `initDB()`.

### Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `CONNECTION_STRING` | yes | — | PostgreSQL connection string |
| `JWT_SECRET` | yes | — | Secret used to sign JWTs |
| `PORT` | no | `5000` | Port the server listens on |
| `NODE_ENV` | no | `development` | Node environment |
| `JWT_EXPIRES_IN` | no | `7d` | Access token lifetime |
| `BCRYPT_SALT_ROUNDS` | no | `10` | bcrypt salt rounds (8–12 allowed) |
| `CORS_ORIGIN` | no | `*` | Allowed origin(s), comma separated |

### Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `npm run dev` | `tsx watch ./src/server.ts` | Start dev server with reload |
| `npm run build` | `tsup` | Bundle to `dist/` (ESM + CJS) |
| `npm run start` | `node dist/server.js` | Run production build |
| `npm run typecheck` | `tsc --noEmit` | Type-check without emitting |

## 🌐 API Endpoints

Base URL: `http://localhost:5000` (locally) or your live deployment URL.

| # | Method | Endpoint | Access | Description |
| --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/auth/signup` | Public | Register a new user |
| 2 | `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| 3 | `POST` | `/api/issues` | Authenticated | Create a bug / feature request |
| 4 | `GET` | `/api/issues` | Public | List issues with sort/filter |
| 5 | `GET` | `/api/issues/:id` | Public | Get a single issue |
| 6 | `PATCH` | `/api/issues/:id` | Contributor (own, open) / Maintainer (any) | Update issue fields |
| 7 | `DELETE` | `/api/issues/:id` | Maintainer | Delete an issue |
| — | `GET` | `/` | Public | Health check |

Protected endpoints require the header:

```text
Authorization: <token>
```

*(A `Bearer <token>` prefix is also accepted.)*

### 1. Signup

```http
POST /api/auth/signup
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john.doe@devpulse.com",
  "password": "securePassword123",
  "role": "contributor"
}
```

`role` is optional and defaults to `contributor`; allowed values are `contributor` and `maintainer`.

**201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@devpulse.com",
    "role": "contributor",
    "created_at": "2026-01-20T09:00:00.000Z",
    "updated_at": "2026-01-20T09:00:00.000Z"
  }
}
```

### 2. Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john.doe@devpulse.com",
  "password": "securePassword123"
}
```

**200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<jwt>",
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john.doe@devpulse.com",
      "role": "contributor",
      "created_at": "2026-01-20T09:00:00.000Z",
      "updated_at": "2026-01-20T09:00:00.000Z"
    }
  }
}
```

The JWT payload contains `id`, `name`, `email`, and `role`.

### 3. Create Issue

```http
POST /api/issues
Authorization: <jwt>
Content-Type: application/json

{
  "title": "Database connection timeout under load",
  "description": "Pool exhausts after 50+ concurrent queries, causing 500 errors",
  "type": "bug"
}
```

- `title`: required, max 150 characters
- `description`: required, min 20 characters
- `type`: `bug` or `feature_request`

`reporter_id` is taken from the verified token, never from the body.

**201 Created** — returns the created issue with `status: "open"` and `reporter_id`.

### 4. Get All Issues

```http
GET /api/issues?sort=newest&type=bug&status=open
```

| Query Param | Values | Default |
| --- | --- | --- |
| `sort` | `newest`, `oldest` | `newest` |
| `type` | `bug`, `feature_request` | none |
| `status` | `open`, `in_progress`, `resolved` | none |

**200 OK**

```json
{
  "success": true,
  "message": "Issues retrived successfully",
  "data": [
    {
      "id": 1,
      "title": "Database connection timeout under load",
      "description": "Pool exhausts after 50+ concurrent queries, causing 500 errors",
      "type": "bug",
      "status": "open",
      "reporter": { "id": 1, "name": "John Doe", "role": "contributor" },
      "created_at": "2026-01-20T10:30:00.000Z",
      "updated_at": "2026-01-20T10:30:00.000Z"
    }
  ]
}
```

### 5. Get Single Issue

```http
GET /api/issues/1
```

**200 OK** — same issue shape as above. Returns `404` when the issue does not exist.

### 6. Update Issue

```http
PATCH /api/issues/1
Authorization: <jwt>
Content-Type: application/json

{
  "title": "Updated title",
  "description": "Updated description with reproduction steps...",
  "type": "bug"
}
```

Any combination of `title`, `description`, `type`, and `status` may be sent (at least one field required). Omitted fields keep their current values.

- **Maintainer:** may update any field of any issue, including `status`.
- **Contributor:** may update only their own issue, only while its status is `open`, and may not change `status`.

**200 OK**

```json
{
  "success": true,
  "message": "Issue updated successfully",
  "data": {
    "id": 1,
    "title": "Updated title",
    "description": "Updated description with reproduction steps...",
    "type": "bug",
    "status": "in_progress",
    "reporter_id": 1,
    "created_at": "2026-01-20T10:30:00.000Z",
    "updated_at": "2026-01-20T14:45:00.000Z"
  }
}
```

### 7. Delete Issue

```http
DELETE /api/issues/1
Authorization: <maintainer-jwt>
```

**200 OK**

```json
{
  "success": true,
  "message": "Issue deleted successfully"
}
```

### Response Formats

Success:

```json
{ "success": true, "message": "Operation description", "data": {} }
```

Error:

```json
{ "success": false, "message": "Error description", "errors": {} }
```

### Status Codes

| Code | Meaning |
| --- | --- |
| `200` | OK — successful GET / login / PATCH / DELETE |
| `201` | Created — successful signup / issue creation |
| `400` | Bad Request — validation errors, duplicate email, invalid JSON |
| `401` | Unauthorized — missing, invalid, or expired token; wrong login credentials |
| `403` | Forbidden — valid token but insufficient role/ownership |
| `404` | Not Found — issue does not exist / unknown route |
| `409` | Conflict — contributor editing an issue that is no longer `open` |
| `500` | Internal Server Error — unexpected error |

## 🔐 Roles & Permissions

| Role | Permissions |
| --- | --- |
| **contributor** | Register/login, create issues, view all issues, update own issue (only while `open`, not `status`) |
| **maintainer** | All contributor permissions, update any issue field on any issue, change `status` independently, delete any issue |

## 🗄️ Database Schema

### `users`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `SERIAL PRIMARY KEY` | Auto-incrementing id |
| `name` | `VARCHAR(100) NOT NULL` | Display name |
| `email` | `VARCHAR(255) UNIQUE NOT NULL` | Login email |
| `password` | `TEXT NOT NULL` | bcrypt hash, never returned |
| `role` | `VARCHAR(20) NOT NULL DEFAULT 'contributor'` | `contributor` or `maintainer` |
| `created_at` | `TIMESTAMP DEFAULT NOW()` | Creation time |
| `updated_at` | `TIMESTAMP DEFAULT NOW()` | Updated on every change |

### `issues`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `SERIAL PRIMARY KEY` | Auto-incrementing id |
| `title` | `VARCHAR(150) NOT NULL` | Max 150 characters |
| `description` | `TEXT NOT NULL` | Min 20 characters |
| `type` | `VARCHAR(20) NOT NULL` | `bug` or `feature_request` |
| `status` | `VARCHAR(20) NOT NULL DEFAULT 'open'` | `open`, `in_progress`, `resolved` |
| `reporter_id` | `INT NOT NULL` | User id (validated in application logic, no FK) |
| `created_at` | `TIMESTAMP DEFAULT NOW()` | Creation time |
| `updated_at` | `TIMESTAMP DEFAULT NOW()` | Updated on every change |

Reporter details are attached with separate parameterized queries (`WHERE id = ANY($1::int[])`) — no SQL JOINs.

## ☁️ Deployment (Vercel)

1. Push the repository to GitHub.
2. Import the project in Vercel.
3. Set environment variables: `CONNECTION_STRING`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`, `CORS_ORIGIN` (your frontend origin), `NODE_ENV=production`.
4. Vercel uses `api/index.ts` as the serverless entrypoint; `vercel.json` rewrites every request to it.
5. `npm run build` is only for local production runs — `dist/` is not committed or deployed.
6. Relative imports include the `.js` extension (required for Node ESM and Vercel's per-file TypeScript transpile).

Use NeonDB / Supabase / ElephantSQL for the hosted PostgreSQL database.
