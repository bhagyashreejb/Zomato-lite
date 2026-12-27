const crypto = require('crypto');
const { getSql } = require('../db');
const { httpError } = require('../http');

function requireModerator(req) {
  const expected = process.env.MODERATOR_TOKEN;
  if (!expected) throw httpError(404, 'Not found.');
  const provided = String(req.headers['x-moderator-token'] || '');
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw httpError(401, 'Invalid moderator token.');
  }
}

async function getQueue() {
  const sql = getSql();
  const [reports, hidden] = await Promise.all([
    sql`
      SELECT
        rp.id AS report_id, rp.reason, rp.device_key, rp.created_at AS reported_at,
        r.id AS review_id, r.display_name, r.stars, r.text, r.status,
        rest.id AS restaurant_id, rest.name AS restaurant_name,
        (SELECT count(DISTINCT rp2.device_key)::int FROM reports rp2 WHERE rp2.review_id = r.id) AS report_count
      FROM reports rp
      JOIN reviews r ON r.id = rp.review_id
      JOIN restaurants rest ON rest.id = r.restaurant_id
      ORDER BY rp.created_at DESC
      LIMIT 100
    `,
    sql`
      SELECT r.id, r.restaurant_id, r.display_name, r.stars, r.text, r.status, r.created_at,
        (SELECT count(DISTINCT rp.device_key)::int FROM reports rp WHERE rp.review_id = r.id) AS report_count
      FROM reviews r
      WHERE r.status = 'hidden'
      ORDER BY r.created_at DESC
      LIMIT 100
    `,
  ]);
  return { reports, hidden };
}

async function setReviewStatus(reviewId, status) {
  if (status !== 'visible' && status !== 'hidden') {
    throw httpError(400, 'Status must be visible or hidden.');
  }
  const sql = getSql();
  const rows = await sql`
    UPDATE reviews SET status = ${status}
    WHERE id = ${reviewId}
    RETURNING id, status
  `;
  if (!rows.length) throw httpError(404, 'Review not found.');
  return rows[0];
}

module.exports = { requireModerator, getQueue, setReviewStatus };
