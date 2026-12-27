const { neon } = require('@neondatabase/serverless');

let cached = null;

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not configured');
  }
  if (!cached || cached.__url !== url) {
    const sql = neon(url, { fetchOptions: { cache: 'no-store' } });
    sql.__url = url;
    cached = sql;
  }
  return cached;
}

module.exports = { getSql };
