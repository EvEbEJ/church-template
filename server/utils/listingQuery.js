function getFacets(items) {
  const unique = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
  return {
    categories: unique(items.map((item) => item.category)),
    tags: unique(items.flatMap((item) => item.tags || [])),
    years: unique(items.map((item) => item.date?.slice(0, 4))).sort((a, b) => b.localeCompare(a)),
    series: unique(items.map((item) => item.series)),
    speakers: unique(items.map((item) => item.speaker)),
  };
}

function positiveInteger(value, fallback) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

function queryListing(items, type, query) {
  const facets = getFacets(items);
  if (type === 'staff') {
    const ordered = [...items].sort((a, b) => a.order - b.order);
    return {
      items: ordered,
      total: ordered.length,
      page: 1,
      pageSize: ordered.length,
      totalPages: 1,
      facets,
    };
  }

  const page = positiveInteger(query.page, 1);
  const pageSize = positiveInteger(query.limit, 9);
  const search = typeof query.q === 'string' ? query.q.trim().toLocaleLowerCase() : '';
  const filterFields = type === 'sermons'
    ? ['category', 'tag', 'series', 'speaker', 'year']
    : ['category', 'tag', 'year'];
  let filtered = items.filter((item) => {
    if (search) {
      const searchable = [
        item.title,
        item.summary,
        item.speaker,
        item.author,
        ...(item.tags || []),
      ].filter(Boolean).join(' ').toLocaleLowerCase();
      if (!searchable.includes(search)) return false;
    }

    for (const field of filterFields) {
      if (typeof query[field] !== 'string' || !query[field]) continue;
      if (field === 'tag') {
        if (!(item.tags || []).includes(query.tag)) return false;
      } else if (field === 'year') {
        if (item.date?.slice(0, 4) !== query.year) return false;
      } else if (item[field] !== query[field]) {
        return false;
      }
    }

    if (type === 'events' && (query.when === 'upcoming' || query.when === 'past')) {
      const currentDate = new Date();
      const today = [
        currentDate.getFullYear(),
        String(currentDate.getMonth() + 1).padStart(2, '0'),
        String(currentDate.getDate()).padStart(2, '0'),
      ].join('-');
      if (query.when === 'upcoming' && item.date < today) return false;
      if (query.when === 'past' && item.date >= today) return false;
    }
    return true;
  });

  const sort = query.sort === 'oldest'
    ? 'oldest'
    : query.sort === 'newest'
      ? 'newest'
      : type === 'events' && query.when === 'upcoming'
        ? 'oldest'
        : 'newest';
  filtered = [...filtered].sort((a, b) => (
    sort === 'oldest'
      ? a.date.localeCompare(b.date)
      : b.date.localeCompare(a.date)
  ));

  const total = filtered.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
    facets,
  };
}

function getDetail(items, type, slug) {
  const index = items.findIndex((item) => item.slug === slug);
  if (index === -1) return null;

  const item = items[index];
  const itemTags = new Set(item.tags || []);
  const related = items
    .filter((candidate) => candidate.slug !== slug)
    .map((candidate) => {
      const sharedTags = (candidate.tags || []).filter((tag) => itemTags.has(tag)).length;
      const sameSecondaryField = type === 'sermons'
        ? Boolean(item.series && candidate.series === item.series)
        : Boolean(item.category && candidate.category === item.category);
      return { candidate, sharedTags, sameSecondaryField };
    })
    .sort((a, b) => (
      b.sharedTags - a.sharedTags
      || Number(b.sameSecondaryField) - Number(a.sameSecondaryField)
      || b.candidate.date.localeCompare(a.candidate.date)
    ))
    .slice(0, 3)
    .map(({ candidate }) => candidate);

  if (type === 'events') {
    return { item, related, prev: null, next: null };
  }

  const dateOrdered = [...items].sort((a, b) => (
    b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)
  ));
  const currentIndex = dateOrdered.findIndex((candidate) => candidate.slug === slug);
  const older = dateOrdered[currentIndex + 1];
  const newer = dateOrdered[currentIndex - 1];
  const toReference = (candidate) => candidate
    ? { slug: candidate.slug, title: candidate.title }
    : null;

  return {
    item,
    related,
    prev: toReference(older),
    next: toReference(newer),
  };
}

module.exports = { getDetail, queryListing };
