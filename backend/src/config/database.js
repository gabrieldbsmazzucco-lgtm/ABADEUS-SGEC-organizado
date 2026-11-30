import pg from "pg";
import fs from "node:fs";
import "dotenv/config";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    ca: fs.readFileSync(
      new URL("../../certs/supabase-ca.crt", import.meta.url),
      "utf8",
    ),
    rejectUnauthorized: true,
  },
});
