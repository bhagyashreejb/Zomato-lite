const { getSql } = require('../db');
const { httpError } = require('../http');
const {
  MAX_POSTS_PER_DAY,
  TAG_CATALOG,
  validateReview,
} = require('../validation');

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const SORTS = new Set(['newest', 'oldest', 'highest', 'lowest']);
const ALL_TAGS = new Set([...TAG_CATALOG.like, ...TAG_CATALOG.dislike]);

function formatReview(row) {
  return {
    id: row.id,
    display_name: row.display_name,
    stars: row.stars,
    text: row.text,
    tags: Array.isArray(row.tags) ? row.tags : [],
    has_verified_order: row.order_id !== null && row.order_id !== undefined,
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}

function parseListOptions(query) {
  const limitRaw = Number(query.limit);
  const limit = Number.isInteger(limitRaw) && limitRaw > 0
    ? Math.min(limitRaw, MAX_LIMIT)
    : DEFAULT_LIMIT;
  const offsetRaw = Number(query.offset);
  const offset = Number.isInteger(offsetRaw) && offsetRaw >= 0 ? offsetRaw : 0;
  const sort = SORTS.has(query.sort) ? query.sort : 'newest';
  let stars = null;
  if (query.stars !== undefined && query.stars !== '' && query.stars !== 'all') {
    const s = Number(query.stars);
    if (!Number.isInteger(s) || s < 1 || s > 5) throw httpError(400, 'Star filter must be 1 to 5.');
    stars = s;
  }
  let tag = null;
  if (query.tag !== undefined && query.tag !== '' && query.tag !== 'all') {
    const t = String(query.tag).trim();
    if (!ALL_TAGS.has(t)) throw httpError(400, 'Unknown tag filter.');
    tag = t;
  }
  return { limit, offset, sort, stars, tag };
}

async function listReviews(restaurantId, query = {}) {
  const sql = getSql();
  const exists = await sql`SELECT 1 FROM restaurants WHERE id = ${restaurantId} LIMIT 1`;
  if (!exists.length) throw httpError(404, 'Restaurant not found.');

  const { limit, offset, sort, stars, tag } = parseListOptions(query);
  const rows = await sql`
    SELECT
      r.id, r.display_name, r.stars, r.text, r.created_at, r.order_id,
      COALESCE((
        SELECT json_agg(json_build_object('tag', rt.tag, 'sentiment', rt.sentiment)
                        ORDER BY rt.sentiment, rt.tag)
        FROM review_tags rt
        WHERE rt.review_id = r.id
      ), '[]'::json) AS tags
    FROM reviews r
    WHERE r.restaurant_id = ${restaurantId}
      AND r.status = 'visible'
      AND (${stars}::int IS NULL OR r.stars = ${stars})
      AND (
        ${tag}::text IS NULL
        OR EXISTS (
          SELECT 1 FROM review_tags rt2
          WHERE rt2.review_id = r.id AND rt2.tag = ${tag}
        )
      )
    ORDER BY
      CASE WHEN ${sort} = 'oldest' THEN r.created_at END ASC,
      CASE WHEN ${sort} = 'highest' THEN r.stars END DESC,
      CASE WHEN ${sort} = 'lowest' THEN r.stars END ASC,
      r.created_at DESC,
      r.id DESC
    LIMIT ${limit + 1} OFFSET ${offset}
  `;

  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).map(formatReview);
  return {
    reviews: page,
    has_more: hasMore,
    next_offset: hasMore ? offset + page.length : null,
  };
}

async function createReview(restaurantId, body, deviceKey) {
  const payload = validateReview(body, deviceKey);
  const sql = getSql();
  const restaurant = await sql`SELECT id FROM restaurants WHERE id = ${restaurantId} LIMIT 1`;
  if (!restaurant.length) throw httpError(404, 'Restaurant not found.');

  // All checks + the insert run in one atomic batch transaction (Neon HTTP driver).
  const [daily, duplicate, inserted] = await sql.transaction(() => [
    sql`
      SELECT count(*)::int AS count
      FROM reviews
      WHERE device_key = ${deviceKey}
        AND created_at >= ((now() AT TIME ZONE 'UTC')::date::timestamp AT TIME ZONE 'UTC')
    `,
    sql`
      SELECT 1
      FROM reviews
      WHERE restaurant_id = ${restaurantId}
        AND lower(regexp_replace(btrim(text), '\\s+', ' ', 'g')) = ${payload.text_key}
      LIMIT 1
    `,
    sql`
      INSERT INTO reviews (restaurant_id, display_name, stars, text, status, device_key)
      SELECT ${restaurantId}, ${payload.display_name}, ${payload.stars}, ${payload.text}, 'visible', ${deviceKey}
      WHERE (SELECT count(*)::int FROM reviews
             WHERE device_key = ${deviceKey}
               AND created_at >= ((now() AT TIME ZONE 'UTC')::date::timestamp AT TIME ZONE 'UTC')) < ${MAX_POSTS_PER_DAY}
        AND NOT EXISTS (SELECT 1 FROM reviews
                        WHERE restaurant_id = ${restaurantId}
                          AND lower(regexp_replace(btrim(text), '\\s+', ' ', 'g')) = ${payload.text_key})
      RETURNING id, display_name, stars, text, order_id, created_at
    `,
  ]);

  // Junk filter 1: no more than 3 posts per device per UTC day.
  if (Number(daily[0].count) >= MAX_POSTS_PER_DAY) {
    throw httpError(429, `Daily limit of ${MAX_POSTS_PER_DAY} reviews per device reached. Please try again tomorrow.`);
  }
  // Junk filter 2: reject exact duplicate text for the same restaurant.
  if (duplicate.length || !inserted.length) {
    throw httpError(400, 'This exact review has already been posted for this restaurant.');
  }

  const review = inserted[0];
  if (payload.tags.length) {
    const tagQueries = payload.tags.map((item) => sql`
      INSERT INTO review_tags (review_id, tag, sentiment)
      VALUES (${review.id}, ${item.tag}, ${item.sentiment})
      ON CONFLICT DO NOTHING
    `);
    await sql.transaction(() => tagQueries);
  }

  return formatReview({ ...review, tags: payload.tags, status: 'visible' });
}

module.exports = { listReviews, createReview, parseListOptions, formatReview };
