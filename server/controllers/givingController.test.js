const test = require('node:test');
const assert = require('node:assert/strict');
const { isHttpsUrl, sanitizeGivingConfig } = require('./givingController');

test('giving config keeps HTTPS URLs and omits invalid URL fields with warnings', () => {
  const warnings = [];
  const config = sanitizeGivingConfig({
    givingUrl: 'javascript:alert(1)',
    manageGivingUrl: 'http://giving.example.com',
    transparency: {
      reportUrl: 'data:text/html,unsafe',
      reportLabel: 'Annual report',
    },
  }, (message) => warnings.push(message));

  assert.equal(Object.hasOwn(config, 'givingUrl'), false);
  assert.equal(Object.hasOwn(config, 'manageGivingUrl'), false);
  assert.equal(Object.hasOwn(config.transparency, 'reportUrl'), false);
  assert.equal(config.transparency.reportLabel, 'Annual report');
  assert.equal(warnings.length, 3);

  const validConfig = sanitizeGivingConfig({
    givingUrl: 'https://giving.example.com',
    manageGivingUrl: 'https://giving.example.com/login',
    transparency: { reportUrl: '' },
  });
  assert.equal(validConfig.givingUrl, 'https://giving.example.com');
  assert.equal(validConfig.manageGivingUrl, 'https://giving.example.com/login');
  assert.equal(validConfig.transparency.reportUrl, '');
});

test('HTTPS URL validation rejects credentials and malformed input', () => {
  assert.equal(isHttpsUrl('https://giving.example.com'), true);
  assert.equal(isHttpsUrl('https://user:pass@giving.example.com'), false);
  assert.equal(isHttpsUrl('javascript:alert(1)'), false);
  assert.equal(isHttpsUrl(''), false);
});
