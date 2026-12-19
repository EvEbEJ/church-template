export function getHttpsUrl(value) {
  if (typeof value !== 'string' || value.length === 0 || value !== value.trim()) return '';

  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? value : '';
  } catch {
    return '';
  }
}

export function getEmailAddress(value) {
  if (typeof value !== 'string') return '';
  const email = value.trim();
  return /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email) ? email : '';
}

export function getPhoneNumber(value) {
  if (typeof value !== 'string') return '';
  const phone = value.replace(/[^\d+]/g, '');
  return /^\+?\d{7,15}$/.test(phone) ? phone : '';
}
