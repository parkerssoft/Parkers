// Creates (or resets the password of) an admin user and prints a one-time password.
// Usage: npm run admin:create -- --email you@parkersconsultings.com --name "Your Name" [--role admin|editor]
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { pool, one, query } from './db.js'

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => (cur.startsWith('--') ? [...acc, [cur.slice(2), arr[i + 1]]] : acc), []),
)

async function main() {
  const email = (args.email || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Pass a valid --email')
  const name = args.name || email.split('@')[0]
  const role = args.role === 'editor' ? 'editor' : 'admin'
  const password = crypto.randomBytes(9).toString('base64url')
  const hash = await bcrypt.hash(password, 12)

  const existing = await one('SELECT id FROM users WHERE email = ?', [email])
  if (existing) {
    await query('UPDATE users SET password_hash = ?, is_active = 1 WHERE id = ?', [hash, existing.id])
    console.log(`Password reset for ${email}.`)
  } else {
    await query('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [name, email, hash, role])
    console.log(`Created ${role} ${email}.`)
  }
  console.log(`Temporary password: ${password}`)
  console.log('Sign in at /admin and change it from "My account".')
}

main()
  .catch((err) => {
    console.error(err.message)
    process.exitCode = 1
  })
  .finally(() => pool.end())
