const test = require('node:test');
const assert = require('node:assert/strict');
const { applyPageTextEdits, collectEditablePageText } = require('./pageContent');

test('page text inventory includes copy but excludes layout and destinations', () => {
  const page = require('../data/pages/about.json');
  const fields = collectEditablePageText(page);
  const fieldIds = fields.map((field) => field.id);
  assert.ok(fieldIds.includes('["title"]'));
  assert.ok(fieldIds.includes('["blocks",0,"body",0]'));
  assert.ok(fieldIds.includes('["blocks",1,"link","label"]'));
  assert.equal(fieldIds.includes('["variant"]'), false);
  assert.equal(fieldIds.includes('["heroImage"]'), false);
  assert.equal(fieldIds.includes('["blocks",1,"surface"]'), false);
  assert.equal(fieldIds.includes('["blocks",1,"link","to"]'), false);
});

test('text edits preserve all page structure and reject unknown or invalid fields', () => {
  const source = require('../data/pages/about.json');
  const before = JSON.stringify(source);
  const changed = applyPageTextEdits(source, {
    '["title"]': 'New page title',
    '["blocks",0,"body",0]': 'New paragraph',
  });
  assert.deepEqual(changed.errors, {});
  assert.equal(changed.page.title, 'New page title');
  assert.equal(changed.page.variant, source.variant);
  assert.deepEqual(changed.page.blocks.map((block) => block.type), source.blocks.map((block) => block.type));
  assert.deepEqual(changed.page.blocks[1].link, source.blocks[1].link);
  assert.equal(JSON.stringify(source), before);

  assert.ok(applyPageTextEdits(source, { '["variant"]': 'guide' }).errors._form);
  assert.ok(applyPageTextEdits(source, { '["title"]': 12 }).errors['["title"]']);
  assert.ok(applyPageTextEdits(source, { '["title"]': 'x'.repeat(10_001) }).errors['["title"]']);
});

test('editing formatted page paragraphs preserves inline marks and link destinations', () => {
  const page = JSON.parse(JSON.stringify(require('../data/pages/beliefs.json')));
  page.blocks[0].body[0] = {
    type: 'paragraph',
    children: [
      { text: 'Keep bold', bold: true },
      { text: ' and the link', href: 'https://example.com' },
    ],
  };
  const [boldText, linkedText] = collectEditablePageText(page)
    .filter((field) => field.label.startsWith('Block 1 · Paragraph 1'));
  const changed = applyPageTextEdits(page, {
    [boldText.id]: 'Still bold',
    [linkedText.id]: 'Still linked',
  });
  assert.deepEqual(changed.page.blocks[0].body[0].children, [
    { text: 'Still bold', bold: true },
    { text: 'Still linked', href: 'https://example.com' },
  ]);
});
