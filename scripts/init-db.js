#!/usr/bin/env node
// Loads .env locally (no extra dependency), then applies db/schema.sql and db/seed.sql.
const fs = require('fs');
const path = require('path');
const { neon } = require('@neondatabase/serverless');

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

async function main() {
  loadEnv(path.join(__dirname, '..', '.env'));
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is missing. Copy .env.example to .env first.');
  const sql = neon(url, { fetchOptions: { cache: 'no-store' } });
  for (const file of ['schema.sql', 'seed.sql']) {
    const contents = fs.readFileSync(path.join(__dirname, '..', 'db', file), 'utf8');
    const statements = contents
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
      .filter(Boolean);
    for (const statement of statements) {
      await sql.query(statement);
    }
    console.log(`Applied db/${file} (${statements.length} statements)`);
  }
  const rows = await sql`SELECT id, name, area FROM restaurants ORDER BY id`;
  console.table(rows);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
