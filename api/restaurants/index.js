const { handle, json, requireMethod } = require('../../lib/http');
const { listRestaurants } = require('../../lib/services/restaurantService');

module.exports = handle(async (req, res) => {
  requireMethod(req, 'GET');
  const restaurants = await listRestaurants();
  return json(res, 200, { restaurants });
});
