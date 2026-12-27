const blockTypes = new Set([
  'richText', 'imageText', 'cardGrid', 'accordion', 'callout', 'steps', 'quote', 'cta',
]);
const maxFieldLength = 10_000;

function assertText(value, label) {
  if (typeof value !== 'string' || value.length > maxFieldLength) {
    throw new Error(`Page text field is invalid: ${label}.`);
  }
}

function collectEditablePageText(page) {
  if (
    !page || typeof page !== 'object' || Array.isArray(page)
    || typeof page.slug !== 'string'
    || !['editorial', 'visual', 'guide'].includes(page.variant)
    || !Array.isArray(page.blocks)
  ) {
    throw new Error('Page document has an invalid structure.');
  }

  const fields = [];
  const add = (path, label, value) => {
    assertText(value, label);
    fields.push({ id: JSON.stringify(path), label, value });
  };
  if (Object.hasOwn(page, 'title')) add(['title'], 'Page title', page.title);
  if (Object.hasOwn(page, 'subtitle')) add(['subtitle'], 'Page subtitle', page.subtitle);
  if (Object.hasOwn(page, 'heroImageAlt')) {
    add(['heroImageAlt'], 'Hero image description', page.heroImageAlt);
  }

  const addParagraphs = (block, blockIndex, prefix = ['body']) => {
    if (!Array.isArray(block.body)) throw new Error(`Page block ${blockIndex + 1} has invalid body text.`);
    block.body.forEach((paragraph, paragraphIndex) => {
      const label = `Block ${blockIndex + 1} · Paragraph ${paragraphIndex + 1}`;
      if (typeof paragraph === 'string') {
        add(['blocks', blockIndex, ...prefix, paragraphIndex], label, paragraph);
        return;
      }
      if (
        !paragraph || paragraph.type !== 'paragraph' || !Array.isArray(paragraph.children)
        || Object.keys(paragraph).some((key) => !['type', 'children'].includes(key))
      ) {
        throw new Error(`${label} has an unsupported format.`);
      }
      paragraph.children.forEach((node, nodeIndex) => {
        if (
          !node || typeof node !== 'object' || typeof node.text !== 'string'
          || Object.keys(node).some((key) => !['text', 'bold', 'italic', 'href'].includes(key))
        ) {
          throw new Error(`${label} has an unsupported text node.`);
        }
        add(
          ['blocks', blockIndex, ...prefix, paragraphIndex, 'children', nodeIndex, 'text'],
          `${label} · Text ${nodeIndex + 1}`,
          node.text,
        );
      });
    });
  };

  page.blocks.forEach((block, blockIndex) => {
    if (!block || typeof block !== 'object' || Array.isArray(block) || !blockTypes.has(block.type)) {
      throw new Error(`Page block ${blockIndex + 1} has an unsupported type.`);
    }
    const at = (field) => ['blocks', blockIndex, field];
    const addIfPresent = (field, label = `Block ${blockIndex + 1} · ${field}`) => {
      if (Object.hasOwn(block, field)) add(at(field), label, block[field]);
    };
    if (['richText', 'imageText', 'cardGrid', 'accordion', 'steps', 'cta'].includes(block.type)) {
      addIfPresent('heading', `Block ${blockIndex + 1} · Heading`);
    }
    switch (block.type) {
      case 'richText':
      case 'imageText':
        addParagraphs(block, blockIndex);
        if (block.type === 'imageText') {
          addIfPresent('imageAlt', `Block ${blockIndex + 1} · Image description`);
          if (block.link) add(['blocks', blockIndex, 'link', 'label'], `Block ${blockIndex + 1} · Link label`, block.link.label);
        }
        break;
      case 'cardGrid':
        if (!Array.isArray(block.cards)) throw new Error(`Block ${blockIndex + 1} has invalid cards.`);
        block.cards.forEach((card, index) => {
          if (!card || typeof card !== 'object') throw new Error(`Block ${blockIndex + 1} has an invalid card.`);
          add(['blocks', blockIndex, 'cards', index, 'title'], `Block ${blockIndex + 1} · Card ${index + 1} title`, card.title);
          add(['blocks', blockIndex, 'cards', index, 'text'], `Block ${blockIndex + 1} · Card ${index + 1} text`, card.text);
          if (Object.hasOwn(card, 'imageAlt')) {
            add(['blocks', blockIndex, 'cards', index, 'imageAlt'], `Block ${blockIndex + 1} · Card ${index + 1} image description`, card.imageAlt);
          }
        });
        break;
      case 'accordion':
        if (!Array.isArray(block.items)) throw new Error(`Block ${blockIndex + 1} has invalid items.`);
        block.items.forEach((item, index) => {
          add(['blocks', blockIndex, 'items', index, 'question'], `Block ${blockIndex + 1} · Question ${index + 1}`, item.question);
          add(['blocks', blockIndex, 'items', index, 'answer'], `Block ${blockIndex + 1} · Answer ${index + 1}`, item.answer);
        });
        break;
      case 'callout':
        addIfPresent('title', `Block ${blockIndex + 1} · Title`);
        addIfPresent('text', `Block ${blockIndex + 1} · Text`);
        if (block.button) {
          add(['blocks', blockIndex, 'button', 'label'], `Block ${blockIndex + 1} · Button label`, block.button.label);
        }
        break;
      case 'steps':
        if (!Array.isArray(block.steps)) throw new Error(`Block ${blockIndex + 1} has invalid steps.`);
        block.steps.forEach((step, index) => {
          add(['blocks', blockIndex, 'steps', index, 'title'], `Block ${blockIndex + 1} · Step ${index + 1} title`, step.title);
          add(['blocks', blockIndex, 'steps', index, 'text'], `Block ${blockIndex + 1} · Step ${index + 1} text`, step.text);
        });
        break;
      case 'quote':
        addIfPresent('text', `Block ${blockIndex + 1} · Quote`);
        addIfPresent('attribution', `Block ${blockIndex + 1} · Attribution`);
        break;
      case 'cta':
        addIfPresent('text', `Block ${blockIndex + 1} · Text`);
        if (!Array.isArray(block.buttons || [])) throw new Error(`Block ${blockIndex + 1} has invalid buttons.`);
        (block.buttons || []).forEach((button, index) => {
          add(['blocks', blockIndex, 'buttons', index, 'label'], `Block ${blockIndex + 1} · Button ${index + 1} label`, button.label);
        });
        break;
      default:
        throw new Error(`Page block ${blockIndex + 1} has an unsupported type.`);
    }
  });
  return fields;
}

function applyPageTextEdits(page, edits) {
  if (!edits || typeof edits !== 'object' || Array.isArray(edits)) {
    return { errors: { _form: 'Submit page text fields.' } };
  }

  const fields = collectEditablePageText(page);
  const allowed = new Map(fields.map((field) => [field.id, field]));
  const errors = {};
  const updates = [];
  for (const [id, value] of Object.entries(edits)) {
    if (!allowed.has(id)) {
      errors._form = 'Only existing text fields can be edited.';
      continue;
    }
    if (typeof value !== 'string' || value.length > maxFieldLength) {
      errors[id] = 'Enter text no longer than 10,000 characters.';
      continue;
    }
    updates.push([JSON.parse(id), value]);
  }
  if (Object.keys(errors).length) return { errors };

  const updated = JSON.parse(JSON.stringify(page));
  for (const [segments, value] of updates) {
    let parent = updated;
    for (const segment of segments.slice(0, -1)) parent = parent[segment];
    parent[segments.at(-1)] = value;
  }
  return { page: updated, errors };
}

module.exports = { applyPageTextEdits, collectEditablePageText };
