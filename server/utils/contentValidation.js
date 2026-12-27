const sharedFields = [
  'slug', 'title', 'date', 'summary', 'image', 'imageAlt', 'category', 'tags', 'body',
];
const fieldsByType = {
  sermons: [
    ...sharedFields, 'speaker', 'series', 'scripture', 'mediaType', 'mediaUrl', 'videoUrl',
    'audioUrl', 'notesUrl', 'discussionQuestions', 'transcript',
  ],
  posts: [
    ...sharedFields, 'author', 'readingTime', 'authorBio', 'authorPhoto',
  ],
};
const requiredByType = {
  sermons: [...sharedFields.slice(0, 8), 'speaker', 'scripture', 'mediaType'],
  posts: [...sharedFields.slice(0, 8), 'author', 'readingTime'],
};
const textFields = new Set([
  'title', 'date', 'summary', 'image', 'imageAlt', 'category', 'speaker', 'series',
  'scripture', 'mediaType', 'mediaUrl', 'videoUrl', 'audioUrl', 'notesUrl', 'transcript',
  'author', 'authorBio', 'authorPhoto',
]);
const urlFields = new Set([
  'image', 'videoUrl', 'audioUrl', 'notesUrl', 'mediaUrl', 'authorPhoto',
]);

function validUrl(value) {
  if (
    typeof value !== 'string' || !value.trim() || value !== value.trim()
    || /[\\\u0000-\u001f\u007f]/.test(value)
  ) return false;
  if (value.startsWith('/')) {
    return !value.startsWith('//');
  }
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function validateParagraph(paragraph) {
  if (typeof paragraph === 'string') return true;
  if (!paragraph || typeof paragraph !== 'object' || Array.isArray(paragraph)) return false;
  if (Object.keys(paragraph).some((key) => !['type', 'children'].includes(key))) return false;
  if (paragraph.type !== 'paragraph' || !Array.isArray(paragraph.children)) {
    return false;
  }
  return paragraph.children.every((node) => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return false;
    if (Object.keys(node).some((key) => !['text', 'bold', 'italic', 'href'].includes(key))) return false;
    if (typeof node.text !== 'string') return false;
    if (Object.hasOwn(node, 'bold') && node.bold !== true) return false;
    if (Object.hasOwn(node, 'italic') && node.italic !== true) return false;
    if (Object.hasOwn(node, 'href') && (
      typeof node.href !== 'string' || !validUrl(node.href) || !node.text.trim()
    )) return false;
    return true;
  });
}

function validateBody(body) {
  if (!Array.isArray(body) || body.length > 100) return false;
  return body.every((block) => {
    if (!block || typeof block !== 'object' || Array.isArray(block)) return false;
    if (block.type === 'richText' || block.type === 'imageText') {
      if (!Array.isArray(block.body) || block.body.length > 200
        || !block.body.every(validateParagraph)) return false;
      if (block.type === 'imageText' && block.link
        && (typeof block.link !== 'object' || !validUrl(block.link.to))) return false;
    }
    if (block.type === 'callout' && block.button
      && (typeof block.button !== 'object' || !validUrl(block.button.href))) return false;
    if (block.type === 'cta' && block.buttons !== undefined) {
      if (!Array.isArray(block.buttons) || block.buttons.length > 2) return false;
      if (!block.buttons.every((button) => (
        button && typeof button === 'object' && typeof button.label === 'string'
        && (button.section === undefined || ['visit', 'sermons', 'ministries', 'contact'].includes(button.section))
        && (button.href === undefined || validUrl(button.href))
        && (button.section !== undefined || button.href !== undefined)
      ))) return false;
    }
    if (block.type === 'cardGrid' && block.cards !== undefined) {
      if (!Array.isArray(block.cards)) return false;
      if (!block.cards.every((card) => {
        if (!card || typeof card !== 'object') return false;
        if (card.link !== undefined) {
          if (typeof card.link === 'string' && !validUrl(card.link)) return false;
          if (typeof card.link === 'object' && card.link !== null
            && card.link.href !== undefined && !validUrl(card.link.href)) return false;
          if (typeof card.link !== 'string' && (
            typeof card.link !== 'object' || card.link === null
          )) return false;
        }
        return card.href === undefined || validUrl(card.href);
      })) return false;
    }
    return typeof block.type === 'string';
  });
}

function validateContent(type, content, { slug = null } = {}) {
  const errors = {};
  const allowedFields = fieldsByType[type];
  if (!allowedFields) return { errors: { _form: 'Unsupported content type.' } };
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return { errors: { _form: 'Submit a content object.' } };
  }
  for (const key of Object.keys(content)) {
    if (!allowedFields.includes(key)) errors[key] = 'This field is not supported.';
  }
  for (const field of requiredByType[type]) {
    if (!Object.hasOwn(content, field)) errors[field] = 'This field is required.';
  }
  if (typeof content.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(content.slug)) {
    errors.slug = 'Use lowercase letters, numbers, and single hyphens.';
  } else if (slug && content.slug !== slug) {
    errors.slug = 'A saved slug cannot be changed.';
  }

  for (const field of textFields) {
    if (Object.hasOwn(content, field) && (
      typeof content[field] !== 'string' || content[field].length > 20_000
      || (requiredByType[type].includes(field) && !content[field].trim())
    )) {
      errors[field] = 'Enter valid text for this field.';
    }
  }
  for (const field of urlFields) {
    if (Object.hasOwn(content, field) && content[field] !== '' && !validUrl(content[field])) {
      errors[field] = 'Use an HTTPS URL or a safe same-site path.';
    }
  }
  if (Object.hasOwn(content, 'date')) {
    const parsedDate = typeof content.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(content.date)
      ? new Date(`${content.date}T00:00:00.000Z`)
      : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())
      || parsedDate.toISOString().slice(0, 10) !== content.date) {
      errors.date = 'Enter a valid date in YYYY-MM-DD format.';
    }
  }
  if (Object.hasOwn(content, 'tags') && (
    !Array.isArray(content.tags) || content.tags.length > 100
    || content.tags.some((tag) => typeof tag !== 'string' || tag.length > 100)
  )) {
    errors.tags = 'Tags must be an array of short text values.';
  }
  for (const field of ['discussionQuestions']) {
    if (Object.hasOwn(content, field) && (
      !Array.isArray(content[field])
      || content[field].length > 100
      || content[field].some((value) => typeof value !== 'string' || value.length > 2000)
    )) {
      errors[field] = 'Enter a list of text values.';
    }
  }
  if (type === 'sermons' && Object.hasOwn(content, 'mediaType')
    && !['video', 'audio', 'both'].includes(content.mediaType)) {
    errors.mediaType = 'Choose video, audio, or both.';
  }
  if (type === 'posts' && Object.hasOwn(content, 'readingTime')
    && (!Number.isInteger(content.readingTime) || content.readingTime < 1 || content.readingTime > 1000)) {
    errors.readingTime = 'Enter a reading time from 1 to 1000 minutes.';
  }
  if (Object.hasOwn(content, 'body') && !validateBody(content.body)) {
    errors.body = 'Body blocks or rich-text paragraphs are invalid.';
  }
  return { data: content, errors };
}

module.exports = { validUrl, validateBody, validateContent, validateParagraph };
