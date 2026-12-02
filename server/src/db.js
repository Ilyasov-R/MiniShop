import 'dotenv/config';
import pg from 'pg';

// NUMERIC приходит строкой — приводим к числу
pg.types.setTypeParser(1700, (value) => parseFloat(value));

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
