const { getSql } = require('../db');
const { httpError } = require('../http');
const { computeSummary } = require('../validation');

async function getRestaurant(id) {
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, area, cuisine, delivery_minutes, image_url
    FROM restaurants
    WHERE id = ${id}
    LIMIT 1
  `;
  if (!rows.length) throw httpError(404, 'Restaurant not found.');
  const r = rows[0];
  return {
    id: r.id,
    name: r.name,
    area: r.area,
    cuisine: r.cuisine,
    delivery_minutes: Number(r.delivery_minutes),
    image_url: r.image_url,
  };
}

async function listRestaurants() {
  const sql = getSql();
  const [restaurants, starRows, tagRows] = await Promise.all([
    sql`SELECT id, name, area, cuisine, delivery_minutes, image_url FROM restaurants ORDER BY id`,
    sql`SELECT restaurant_id, stars FROM reviews WHERE status = 'visible'`,
    sql`
      SELECT r.restaurant_id, rt.tag, rt.sentiment, count(*)::int AS count
      FROM review_tags rt
      JOIN reviews r ON r.id = rt.review_id
      WHERE r.status = 'visible'
      GROUP BY r.restaurant_id, rt.tag, rt.sentiment
    `,
  ]);

  const starsByRestaurant = new Map();
  for (const row of starRows) {
    if (!starsByRestaurant.has(row.restaurant_id)) starsByRestaurant.set(row.restaurant_id, []);
    starsByRestaurant.get(row.restaurant_id).push(Number(row.stars));
  }
  const tagsByRestaurant = new Map();
  for (const row of tagRows) {
    if (!tagsByRestaurant.has(row.restaurant_id)) tagsByRestaurant.set(row.restaurant_id, []);
    tagsByRestaurant.get(row.restaurant_id).push(row);
  }

  return restaurants.map((r) => ({
    id: r.id,
    name: r.name,
    area: r.area,
    cuisine: r.cuisine,
    delivery_minutes: Number(r.delivery_minutes),
    image_url: r.image_url,
    summary: computeSummary(
      starsByRestaurant.get(r.id) || [],
      tagsByRestaurant.get(r.id) || []
    ),
  }));
}

module.exports = { getRestaurant, listRestaurants };
