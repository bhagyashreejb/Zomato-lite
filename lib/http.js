const DEVICE_KEY_HEADER = 'x-device-key';

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

function getDeviceKey(req) {
  const raw = (req.headers[DEVICE_KEY_HEADER] || '').trim();
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(raw)) return null;
  return raw;
}

function parseId(value) {
  if (!/^\d{1,9}$/.test(String(value || ''))) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16384) {
      const err = new Error('Request body too large');
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Expected a JSON object');
    }
    return parsed;
  } catch {
    const err = new Error('Invalid JSON body');
    err.status = 400;
    throw err;
  }
}

function handle(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (err) {
      if (err && err.status) {
        return json(res, err.status, { error: err.message });
      }
      console.error('API error:', err);
      return json(res, 500, { error: 'Something went wrong. Please try again.' });
    }
  };
}

function requireMethod(req, method) {
  if (req.method !== method) {
    const err = new Error('Method not allowed');
    err.status = 405;
    throw err;
  }
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = {
  DEVICE_KEY_HEADER,
  json,
  getDeviceKey,
  parseId,
  readJsonBody,
  handle,
  requireMethod,
  httpError,
};
