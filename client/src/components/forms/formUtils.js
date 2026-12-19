export const inputClasses = 'min-h-12 w-full rounded-lg border border-neutral-400 bg-neutral-100 px-4 py-2 text-neutral-900 focus-visible:border-primary-800';

export function describedBy(id, helperText, error, extraId) {
  return [
    helperText && `${id}-help`,
    error && `${id}-error`,
    extraId,
  ].filter(Boolean).join(' ') || undefined;
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
