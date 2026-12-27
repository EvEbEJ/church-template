const test = require('node:test');
const assert = require('node:assert/strict');
const { validateContent, validateParagraph } = require('./contentValidation');

test('legacy plain paragraphs and formatted paragraphs validate', () => {
  assert.equal(validateParagraph('A plain paragraph.'), true);
  assert.equal(validateParagraph({
    type: 'paragraph',
    children: [
      { text: 'bold and italic', bold: true, italic: true },
      { text: 'internal link', href: '/sermons/example?ref=1' },
      { text: 'external link', href: 'https://example.com/story' },
    ],
  }), true);
});

test('formatted paragraphs reject unsafe links, empty links, and unknown properties', () => {
  for (const href of ['', '//other.example/path', '/\\other.example', '/bad\npath', 'javascript:alert(1)']) {
    assert.equal(validateParagraph({
      type: 'paragraph',
      children: [{ text: 'unsafe', href }],
    }), false);
  }
  assert.equal(validateParagraph({
    type: 'paragraph',
    children: [{ text: 'unknown', underline: true }],
  }), false);
  assert.equal(validateParagraph({ type: 'paragraph', children: [], extra: true }), false);
  assert.equal(validateParagraph({
    type: 'paragraph',
    children: [{ text: '', href: '/empty-link' }],
  }), false);
});

test('content validation rejects unsafe media and body-block links', () => {
  const sermon = require('../data/sermons.json')[0];
  assert.ok(validateContent('sermons', { ...sermon, notesUrl: 'javascript:alert(1)' }).errors.notesUrl);
  assert.ok(validateContent('sermons', { ...sermon, date: '2026-99-99' }).errors.date);
  assert.ok(validateContent('sermons', {
    ...sermon,
    body: [{
      type: 'cardGrid',
      cards: [{ title: 'Unsafe link', link: {}, href: 'javascript:alert(1)' }],
    }],
  }).errors.body);
});

test('content validation accepts original fields and rejects invalid rich text', () => {
  const post = require('../data/posts.json')[0];
  assert.deepEqual(validateContent('posts', post).errors, {});
  for (const sermon of require('../data/sermons.json')) {
    assert.deepEqual(validateContent('sermons', sermon).errors, {});
  }
  for (const postItem of require('../data/posts.json')) {
    assert.deepEqual(validateContent('posts', postItem).errors, {});
  }
  for (const event of require('../data/events.json')) {
    if (event.body) assert.equal(require('./contentValidation').validateBody(event.body), true);
  }
  for (const filename of require('node:fs').readdirSync(require('node:path').join(__dirname, '../data/pages'))) {
    const page = require(`../data/pages/${filename}`);
    assert.equal(require('./contentValidation').validateBody(page.blocks), true);
  }
  const invalid = validateContent('posts', {
    ...post,
    body: [{
      type: 'richText',
      body: [{ type: 'paragraph', children: [{ text: 'bad', href: 'data:text/html,unsafe' }] }],
    }],
  });
  assert.equal(invalid.errors.body, 'Body blocks or rich-text paragraphs are invalid.');
});
