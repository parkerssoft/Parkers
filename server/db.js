import mysql from 'mysql2/promise'
import { config } from './config.js'

export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  dateStrings: false,
  timezone: 'Z',
})

/** Runs a query and returns rows (SELECT) or the result header (INSERT/UPDATE/DELETE). */
export async function query(sql, params = []) {
  // pool.query escapes ? placeholders client-side; unlike execute() it handles LIMIT ? on all MySQL/MariaDB versions
  const [rows] = await pool.query(sql, params)
  return rows
}

export async function one(sql, params = []) {
  const rows = await query(sql, params)
  return rows[0] || null
}
