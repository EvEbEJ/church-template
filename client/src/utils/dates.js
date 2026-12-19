function parseLocalDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatDate(date, options = { dateStyle: 'long' }) {
  return new Intl.DateTimeFormat('en', options).format(parseLocalDate(date));
}

export function getDateParts(date) {
  const parsedDate = parseLocalDate(date);
  return {
    day: new Intl.DateTimeFormat('en', { day: '2-digit' }).format(parsedDate),
    month: new Intl.DateTimeFormat('en', { month: 'short' }).format(parsedDate),
    monthYear: new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(parsedDate),
  };
}
