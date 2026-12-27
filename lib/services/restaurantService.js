const { getSql } = require('../db');
const { httpError } = require('../http');

async function getRestaurant(id) {
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, area
    FROM restaurants
    WHERE id = ${id}
    LIMIT 1
  `;
  if (!rows.length) throw httpError(404, 'Restaurant not found.');
  const r = rows[0];
  return { id: r.id, name: r.name, area: r.area };
}

module.exports = { getRestaurant };
