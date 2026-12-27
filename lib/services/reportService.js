const { getSql } = require('../db');
const { httpError } = require('../http');
const { HIDE_AFTER_REPORTS, validateReport } = require('../validation');

async function createReport(reviewId, body, deviceKey) {
  const { reason } = validateReport(body, deviceKey);
  const sql = getSql();

  const review = await sql`SELECT id, status FROM reviews WHERE id = ${reviewId} LIMIT 1`;
  if (!review.length) throw httpError(404, 'Review not found.');
  if (review[0].status !== 'visible') {
    throw httpError(409, 'This review is already hidden for moderation.');
  }

  const [inserted, counts, hiddenRows] = await sql.transaction(() => [
    sql`
      INSERT INTO reports (review_id, reason, device_key)
      VALUES (${reviewId}, ${reason}, ${deviceKey})
      ON CONFLICT (review_id, device_key) DO NOTHING
      RETURNING id, review_id, reason, created_at
    `,
    sql`
      SELECT count(DISTINCT device_key)::int AS count
      FROM reports
      WHERE review_id = ${reviewId}
    `,
    sql`
      UPDATE reviews
      SET status = 'hidden'
      WHERE id = ${reviewId} AND status = 'visible'
        AND (SELECT count(DISTINCT device_key) FROM reports WHERE review_id = ${reviewId}) >= ${HIDE_AFTER_REPORTS}
      RETURNING id
    `,
  ]);

  if (!inserted.length) {
    throw httpError(409, 'You have already reported this review.');
  }
  const reportCount = Number(counts[0].count);
  const hidden = hiddenRows.length > 0 || reportCount >= HIDE_AFTER_REPORTS;

  return {
    id: inserted[0].id,
    review_id: inserted[0].review_id,
    reason: inserted[0].reason,
    report_count: reportCount,
    hidden,
  };
}

module.exports = { createReport };
