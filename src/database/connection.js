const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

// Create connection pool
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'docengine_x',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Handle pool events
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

// Initialize database and test connection
async function initializeDatabase() {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('Database connected at:', result.rows[0].now);
    client.release();
    return true;
  } catch (error) {
    console.error('Database connection error:', error.message);
    throw error;
  }
}

// Query function
async function query(text, params) {
  try {
    const result = await pool.query(text, params);
    return result;
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
}

// Get a single row
async function getOne(text, params) {
  const result = await query(text, params);
  return result.rows[0];
}

// Get multiple rows
async function getAll(text, params) {
  const result = await query(text, params);
  return result.rows;
}

// Execute insert/update/delete
async function execute(text, params) {
  const result = await query(text, params);
  return result;
}

// Close pool
async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  getOne,
  getAll,
  execute,
  initializeDatabase,
  closePool
};
