import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();
const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL;
const requiredDatabaseVariables = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const missingDatabaseVariables = databaseUrl
  ? []
  : requiredDatabaseVariables.filter((name) => !process.env[name]);

if (missingDatabaseVariables.length) {
  throw new Error(
    `Database configuration is incomplete. Set DATABASE_URL or all of: ${requiredDatabaseVariables.join(', ')}.`
  );
}

const pool = new Pool(databaseUrl
  ? { connectionString: databaseUrl }
  : {
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME,
    });

pool.on('connect', () => {
  console.log('PostgreSQL connection established');
});

export default pool;
