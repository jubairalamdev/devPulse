import { Pool } from "pg";
import { config } from "../config/config.js";

export const pool = new Pool({
  connectionString: config.connection_string,
});

export const initDB = async (): Promise<void> => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'contributor'
          CHECK (role IN ('contributor', 'maintainer')),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS issues (
        id SERIAL PRIMARY KEY,
        title VARCHAR(150) NOT NULL,
        description TEXT NOT NULL,
        type VARCHAR(20) NOT NULL
          CHECK (type IN ('bug', 'feature_request')),
        status VARCHAR(20) NOT NULL DEFAULT 'open'
          CHECK (status IN ('open', 'in_progress', 'resolved')),
        reporter_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_status ON issues (status)
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_type ON issues (type)
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_reporter_id ON issues (reporter_id)
    `);

    console.log("Database connected successfully!");
  } catch (error) {
    console.error("Failed to initialize the database:", error);
    throw error;
  }
};
