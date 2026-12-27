const test = require('node:test');
const assert = require('node:assert/strict');
const {
  computeSummary,
  validateReview,
  validateReport,
  normalizeText,
} = require('../lib/validation');

const DEVICE = 'device-test-12345';

test('computeSummary averages visible reviews to one decimal with star breakdown', () => {
  const summary = computeSummary([5, 5, 4, 3, 2], [
    { tag: 'Great food', sentiment: 'like', count: 3 },
    { tag: 'Fast service', sentiment: 'like', count: 2 },
    { tag: 'Good value', sentiment: 'like', count: 1 },
    { tag: 'Crowded', sentiment: 'dislike', count: 2 },
    { tag: 'Noisy', sentiment: 'dislike', count: 1 },
  ]);
  assert.equal(summary.average, 3.8);
  assert.equal(summary.count, 5);
  assert.deepEqual(summary.star_breakdown, { 5: 2, 4: 1, 3: 1, 2: 1, 1: 0 });
  assert.deepEqual(summary.top_likes, [
    { tag: 'Great food', count: 3 },
    { tag: 'Fast service', count: 2 },
  ]);
  assert.deepEqual(summary.top_dislikes, [{ tag: 'Crowded', count: 2 }]);
});

test('computeSummary hides tags mentioned fewer than 2 times and caps at top 3', () => {
  const summary = computeSummary([4], [
    { tag: 'Great food', sentiment: 'like', count: 1 },
    { tag: 'A tag', sentiment: 'like', count: 5 },
    { tag: 'B tag', sentiment: 'like', count: 4 },
    { tag: 'C tag', sentiment: 'like', count: 3 },
    { tag: 'D tag', sentiment: 'like', count: 2 },
  ]);
  assert.deepEqual(summary.top_likes.map((t) => t.tag), ['A tag', 'B tag', 'C tag']);
  assert.deepEqual(summary.top_dislikes, []);
});

test('computeSummary handles an empty review list', () => {
  assert.deepEqual(computeSummary([], []), {
    average: 0,
    count: 0,
    star_breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    top_likes: [],
    top_dislikes: [],
  });
});

test('validateReview enforces name, stars, length and tag catalog', () => {
  const valid = validateReview({
    display_name: ' Priya S. ',
    stars: 5,
    text: '  Great food and quick service!  ',
    tags: [
      { tag: 'Great food', sentiment: 'like' },
      { tag: 'Great food', sentiment: 'like' },
    ],
  }, DEVICE);
  assert.equal(valid.display_name, 'Priya S.');
  assert.equal(valid.text, 'Great food and quick service!');
  assert.equal(valid.text_key, 'great food and quick service!');
  assert.equal(valid.tags.length, 1);

  assert.throws(() => validateReview({ display_name: 'A', stars: 5, text: 'Long enough text' }, ''), /device key/i);
  assert.throws(() => validateReview({ display_name: '', stars: 5, text: 'Long enough text' }, DEVICE), /Display name/);
  assert.throws(() => validateReview({ display_name: 'A', stars: 6, text: 'Long enough text' }, DEVICE), /star rating/);
  assert.throws(() => validateReview({ display_name: 'A', stars: 4, text: 'Too short' }, DEVICE), /10-500/);
  assert.throws(() => validateReview({ display_name: 'A', stars: 4, text: 'x'.repeat(501) }, DEVICE), /10-500/);
  assert.throws(() => validateReview({ display_name: 'A', stars: 4, text: 'Long enough text', tags: [{ tag: 'Made up', sentiment: 'like' }] }, DEVICE), /Unknown tag/);
});

test('validateReport enforces reason and device key', () => {
  assert.equal(validateReport({ reason: ' Fake or spam ' }, DEVICE).reason, 'Fake or spam');
  assert.throws(() => validateReport({ reason: '' }, DEVICE), /reason/);
  assert.throws(() => validateReport({ reason: 'Spam' }, ''), /device key/);
});

test('normalizeText collapses whitespace and case', () => {
  assert.equal(normalizeText('  Great\t food   here '), 'great food here');
});
