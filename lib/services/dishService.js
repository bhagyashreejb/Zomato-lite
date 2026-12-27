const { getSql } = require('../db');
const { httpError } = require('../http');

async function getDishes(restaurantId) {
  const sql = getSql();
  const exists = await sql`SELECT 1 FROM restaurants WHERE id = ${restaurantId} LIMIT 1`;
  if (!exists.length) throw httpError(404, 'Restaurant not found.');

  const rows = await sql`
    SELECT id, name, description, price, is_veg, category
    FROM restaurant_dishes
    WHERE restaurant_id = ${restaurantId}
    ORDER BY id
  `;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    price: Number(r.price),
    is_veg: !!r.is_veg,
    category: r.category,
  }));
}

module.exports = { getDishes };
