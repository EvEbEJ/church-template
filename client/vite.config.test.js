import assert from 'node:assert/strict';
import test from 'node:test';
import config from './vite.config.js';

test('API proxy preserves the browser host for same-origin admin requests', () => {
  assert.equal(config.server.proxy['/api'].changeOrigin, false);
});
