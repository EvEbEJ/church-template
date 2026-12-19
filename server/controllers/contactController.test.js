const test = require('node:test');
const assert = require('node:assert/strict');
const {
  hasElapsedMinimumTime,
  isHoneypotFilled,
  validatePayload,
} = require('./contactController');

test('contact submissions trim input and accept the supported ministry topic', () => {
  const { data, errors } = validatePayload('contact', {
    name: '  Taylor  ',
    email: ' taylor@example.com ',
    phone: '',
    topic: 'Get involved in a ministry',
    ministry: 'outreach',
    message: '  I would like to help.  ',
    website: '',
    submittedAt: String(Date.now() - 4000),
  });

  assert.deepEqual(errors, {});
  assert.equal(data.name, 'Taylor');
  assert.equal(data.email, 'taylor@example.com');
  assert.equal(data.message, 'I would like to help.');
  assert.equal(data.ministry, 'outreach');
});

test('contact validation rejects invalid emails, header newlines, topics, and ministries', () => {
  const { errors } = validatePayload('contact', {
    name: 'Taylor\nInjected',
    email: 'not-an-email',
    topic: 'Unknown topic',
    ministry: 'unknown-ministry',
    message: 'Hello',
  });

  assert.equal(errors.name, 'Line breaks are not allowed.');
  assert.equal(errors.email, 'Enter a valid email address.');
  assert.equal(errors.topic, 'Choose a valid topic.');
  assert.equal(errors.ministry, 'Choose a valid ministry.');

  const mismatchedMinistry = validatePayload('contact', {
    name: 'Taylor',
    email: 'taylor@example.com',
    topic: 'General question',
    ministry: 'outreach',
    message: 'Hello',
  });
  assert.equal(mismatchedMinistry.errors.ministry, 'A ministry can only be selected for ministry inquiries.');
});

test('prayer submissions allow optional identity fields but require a valid privacy choice', () => {
  const { data, errors } = validatePayload('prayer', {
    name: ' ',
    email: '',
    request: 'Please pray for my family.',
    privacy: 'prayer-team',
    website: '',
    submittedAt: String(Date.now() - 4000),
  });

  assert.deepEqual(errors, {});
  assert.equal(data.name, '');
  assert.equal(data.email, '');
  assert.equal(data.privacy, 'prayer-team');

  const invalid = validatePayload('prayer', {
    request: 'Please pray.',
    privacy: 'public',
  });
  assert.equal(invalid.errors.privacy, 'Choose a valid privacy option.');
});

test('validation rejects unknown fields and accepts only a filled string honeypot as spam', () => {
  const { errors } = validatePayload('prayer', {
    name: '',
    email: '',
    request: 'Please pray.',
    privacy: 'prayer-team',
    extra: 'unexpected',
  });

  assert.equal(errors._form, 'The submission contains unexpected fields.');
  assert.equal(isHoneypotFilled({ website: 'bot content' }), true);
  assert.equal(isHoneypotFilled({ website: '' }), false);
  assert.equal(hasElapsedMinimumTime({ submittedAt: String(Date.now()) }), false);
  assert.equal(hasElapsedMinimumTime({ submittedAt: String(Date.now() - 60_000) }), true);
});
