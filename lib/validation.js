const { httpError } = require('./http');

const MIN_TEXT = 10;
const MAX_TEXT = 500;
const MAX_NAME = 60;
const MAX_TAGS = 6;
const MIN_TAG_MENTIONS = 2;
const TOP_TAGS = 3;
const MAX_POSTS_PER_DAY = 3;
const HIDE_AFTER_REPORTS = 3;
const MAX_REASON = 120;

const LIKE_TAGS = [
  'Great food',
  'Fast service',
  'Friendly staff',
  'Good value',
  'Cozy ambience',
  'Clean place',
  'Good portions',
  'Fresh ingredients',
];

const DISLIKE_TAGS = [
  'Slow service',
  'Overpriced',
  'Crowded',
  'Cold food',
  'Small portions',
  'Noisy',
  'Poor hygiene',
  'Waiting time',
];

const TAG_CATALOG = {
  like: LIKE_TAGS,
  dislike: DISLIKE_TAGS,
};

const REPORT_REASONS = [
  'Fake or spam',
  'Abusive or offensive',
  'Irrelevant',
  'Duplicate review',
  'Other',
];

function charLength(str) {
  return Array.from(str).length;
}

function normalizeText(text) {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

function validateReview(body, deviceKey) {
  if (!deviceKey) {
    throw httpError(400, 'Missing or invalid device key header (X-Device-Key).');
  }
  if (!body || typeof body !== 'object') {
    throw httpError(400, 'Invalid request body.');
  }

  const name = typeof body.display_name === 'string' ? body.display_name.trim() : '';
  if (!name || charLength(name) > MAX_NAME) {
    throw httpError(400, `Display name is required (1-${MAX_NAME} characters).`);
  }

  const stars = Number(body.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    throw httpError(400, 'Please pick a star rating from 1 to 5.');
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const textLen = charLength(text);
  if (textLen < MIN_TEXT || textLen > MAX_TEXT) {
    throw httpError(400, `Review must be ${MIN_TEXT}-${MAX_TEXT} characters.`);
  }

  let tags = [];
  if (body.tags !== undefined && body.tags !== null) {
    if (!Array.isArray(body.tags) || body.tags.length > MAX_TAGS) {
      throw httpError(400, `Choose up to ${MAX_TAGS} tags.`);
    }
    const seen = new Set();
    for (const item of body.tags) {
      if (!item || typeof item !== 'object') {
        throw httpError(400, 'Invalid tag.');
      }
      const sentiment = item.sentiment;
      const tag = typeof item.tag === 'string' ? item.tag.trim() : '';
      if (!TAG_CATALOG[sentiment] || !TAG_CATALOG[sentiment].includes(tag)) {
        throw httpError(400, 'Unknown tag or sentiment.');
      }
      const key = `${sentiment}:${tag}`;
      if (!seen.has(key)) {
        seen.add(key);
        tags.push({ tag, sentiment });
      }
    }
  }

  return {
    display_name: name,
    stars,
    text,
    tags,
    text_key: normalizeText(text),
  };
}

function validateReport(body, deviceKey) {
  if (!deviceKey) {
    throw httpError(400, 'Missing or invalid device key header (X-Device-Key).');
  }
  const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
  if (!reason || charLength(reason) > MAX_REASON) {
    throw httpError(400, `Please select or enter a reason (1-${MAX_REASON} characters).`);
  }
  return { reason };
}

function computeSummary(starsList, tagCounts) {
  const count = starsList.length;
  const starBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let total = 0;
  for (const stars of starsList) {
    total += stars;
    starBreakdown[stars] = (starBreakdown[stars] || 0) + 1;
  }
  const average = count === 0 ? 0 : Math.round((total / count) * 10) / 10;

  const sortTags = (a, b) => b.count - a.count || a.tag.localeCompare(b.tag);
  const top = (sentiment) =>
    tagCounts
      .filter((t) => t.sentiment === sentiment && Number(t.count) >= MIN_TAG_MENTIONS)
      .sort(sortTags)
      .slice(0, TOP_TAGS)
      .map((t) => ({ tag: t.tag, count: Number(t.count) }));

  return {
    average,
    count,
    star_breakdown: starBreakdown,
    top_likes: top('like'),
    top_dislikes: top('dislike'),
  };
}

module.exports = {
  MIN_TEXT,
  MAX_TEXT,
  MAX_NAME,
  MAX_TAGS,
  MIN_TAG_MENTIONS,
  TOP_TAGS,
  MAX_POSTS_PER_DAY,
  HIDE_AFTER_REPORTS,
  MAX_REASON,
  LIKE_TAGS,
  DISLIKE_TAGS,
  TAG_CATALOG,
  REPORT_REASONS,
  charLength,
  normalizeText,
  validateReview,
  validateReport,
  computeSummary,
};
