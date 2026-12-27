const { handle, json, parseId, requireMethod } = require('../../../lib/http');
const { getDishes } = require('../../../lib/services/dishService');

module.exports = handle(async (req, res) => {
  requireMethod(req, 'GET');
  const id = parseId(req.query.id);
  if (!id) return json(res, 400, { error: 'Invalid restaurant id.' });
  const dishes = await getDishes(id);
  return json(res, 200, { dishes });
});
