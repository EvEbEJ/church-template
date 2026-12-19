const staticRoutes = [
  { slug: 'sermons', title: 'Sermons', to: '/sermons' },
  { slug: 'blog', title: 'Blog', to: '/blog' },
  { slug: 'events', title: 'Events', to: '/events' },
  { slug: 'staff', title: 'Staff', to: '/staff' },
  { slug: 'about', title: 'About', to: '/about' },
  { slug: 'contact', title: 'Contact', to: '/contact' },
  { slug: 'give', title: 'Giving', to: '/give' },
];

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function levenshtein(left, right) {
  let previousRow = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let row = 1; row <= left.length; row += 1) {
    const currentRow = [row];
    for (let column = 1; column <= right.length; column += 1) {
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      currentRow[column] = Math.min(
        previousRow[column] + 1,
        currentRow[column - 1] + 1,
        previousRow[column - 1] + substitutionCost,
      );
    }
    previousRow = currentRow;
  }
  return previousRow[right.length];
}

function similarity(left, right) {
  const length = Math.max(left.length, right.length);
  return length ? 1 - levenshtein(left, right) / length : 1;
}

// Examples: "sermon" suggests /sermons; "plan-your-visi" suggests /plan-your-visit.
// Unrelated input such as "does-not-exist" returns no suggestions.
export function suggestPages(segment, contentPages = [], limit = 3) {
  const target = normalize(segment);
  if (!target) return [];

  const candidates = [
    ...staticRoutes,
    ...contentPages
      .filter((page) => page?.slug && page?.title)
      .map((page) => ({ slug: page.slug, title: page.title, to: `/${page.slug}` })),
  ];
  const scores = new Map();

  candidates.forEach((candidate) => {
    if (normalize(candidate.slug) === target) return;
    const score = Math.max(
      similarity(target, normalize(candidate.slug)),
      similarity(target, normalize(candidate.title)),
    );
    if (score < 0.45) return;

    const current = scores.get(candidate.to);
    if (!current || score > current.score) scores.set(candidate.to, { ...candidate, score });
  });

  return [...scores.values()]
    .sort((left, right) => right.score - left.score || left.title.localeCompare(right.title))
    .slice(0, limit);
}
