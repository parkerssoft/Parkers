import { one, query } from './db.js'
import { mergeSiteSettings } from '../src/data/siteDefaults.js'

export async function getSiteSettings() {
  const row = await one("SELECT value FROM settings WHERE name = 'site'")
  let saved = {}
  try {
    saved = row ? JSON.parse(row.value) : {}
  } catch {
    saved = {}
  }
  return mergeSiteSettings(saved)
}

export async function saveSiteSettings(settings) {
  await query("INSERT INTO settings (name, value) VALUES ('site', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify(settings)])
}
