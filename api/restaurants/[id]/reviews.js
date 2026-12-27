const {
  getDeviceKey,
  handle,
  json,
  parseId,
  readJsonBody,
  requireMethod,
} = require('../../../lib/http');
const { createReview, listReviews } = require('../../../lib/services/reviewService');

module.exports = handle(async (req, res) => {
  const id = parseId(req.query.id);
  if (!id) return json(res, 400, { error: 'Invalid restaurant id.' });

  if (req.method === 'GET') {
    const result = await listReviews(id, req.query || {});
    return json(res, 200, result);
  }
  if (req.method === 'POST') {
    const deviceKey = getDeviceKey(req);
    const body = await readJsonBody(req);
    const review = await createReview(id, body, deviceKey);
    return json(res, 201, review);
  }
  return json(res, 405, { error: 'Method not allowed.' });
});
