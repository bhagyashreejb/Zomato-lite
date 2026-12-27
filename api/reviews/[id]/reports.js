const {
  getDeviceKey,
  handle,
  json,
  parseId,
  readJsonBody,
  requireMethod,
} = require('../../../lib/http');
const { createReport } = require('../../../lib/services/reportService');

module.exports = handle(async (req, res) => {
  requireMethod(req, 'POST');
  const id = parseId(req.query.id);
  if (!id) return json(res, 400, { error: 'Invalid review id.' });
  const deviceKey = getDeviceKey(req);
  const body = await readJsonBody(req);
  const report = await createReport(id, body, deviceKey);
  return json(res, 201, report);
});
