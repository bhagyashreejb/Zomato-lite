const { handle, json, parseId, requireMethod } = require('../../../lib/http');
const { getSummary } = require('../../../lib/services/summaryService');

module.exports = handle(async (req, res) => {
  requireMethod(req, 'GET');
  const id = parseId(req.query.id);
  if (!id) return json(res, 400, { error: 'Invalid restaurant id.' });
  const summary = await getSummary(id);
  return json(res, 200, summary);
});
