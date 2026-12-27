const { handle, json, parseId, requireMethod } = require('../../../lib/http');
const { getRestaurant } = require('../../../lib/services/restaurantService');

module.exports = handle(async (req, res) => {
  requireMethod(req, 'GET');
  const id = parseId(req.query.id);
  if (!id) return json(res, 400, { error: 'Invalid restaurant id.' });
  const restaurant = await getRestaurant(id);
  return json(res, 200, restaurant);
});
