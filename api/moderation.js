const {
  handle,
  json,
  parseId,
  readJsonBody,
} = require('../lib/http');
const {
  getQueue,
  requireModerator,
  setReviewStatus,
} = require('../lib/services/moderationService');

module.exports = handle(async (req, res) => {
  requireModerator(req);

  if (req.method === 'GET') {
    return json(res, 200, await getQueue());
  }
  if (req.method === 'POST') {
    const body = await readJsonBody(req);
    const id = parseId(body.review_id);
    if (!id) return json(res, 400, { error: 'Invalid review_id.' });
    const updated = await setReviewStatus(id, body.status);
    return json(res, 200, updated);
  }
  return json(res, 405, { error: 'Method not allowed.' });
});
