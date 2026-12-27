const { getSql } = require('../db');
const { httpError } = require('../http');
const { computeSummary } = require('../validation');

async function getSummary(id) {
  const sql = getSql();
  const exists = await sql`SELECT 1 FROM restaurants WHERE id = ${id} LIMIT 1`;
  if (!exists.length) throw httpError(404, 'Restaurant not found.');

  const [starRows, tagRows] = await Promise.all([
    sql`
      SELECT stars, count(*)::int AS count
      FROM reviews
      WHERE restaurant_id = ${id} AND status = 'visible'
      GROUP BY stars
    `,
    sql`
      SELECT rt.tag, rt.sentiment, count(*)::int AS count
      FROM review_tags rt
      JOIN reviews r ON r.id = rt.review_id
      WHERE r.restaurant_id = ${id} AND r.status = 'visible'
      GROUP BY rt.tag, rt.sentiment
    `,
  ]);

  const starsList = [];
  for (const row of starRows) {
    for (let i = 0; i < Number(row.count); i += 1) starsList.push(Number(row.stars));
  }
  return computeSummary(starsList, tagRows);
}

module.exports = { getSummary };
