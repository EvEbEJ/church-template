export default function FormField({
  as = 'div',
  children,
  className = '',
  error,
  helperText,
  id,
  label,
  required = false,
}) {
  const Container = as;

  return (
    <Container
      aria-describedby={as === 'fieldset' ? [helperText && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined : undefined}
      aria-invalid={as === 'fieldset' && error ? 'true' : undefined}
      className={`min-w-0 ${className}`}
      id={as === 'fieldset' ? id : undefined}
    >
      {as === 'fieldset' ? (
        <legend className="mb-2 font-medium text-neutral-900">
          {label}{required && <span aria-hidden="true"> *</span>}
        </legend>
      ) : (
        <label className="mb-2 block font-medium text-neutral-900" htmlFor={id}>
          {label}{required && <span aria-hidden="true"> *</span>}
        </label>
      )}
      {children}
      {helperText && <p className="mt-2 text-sm leading-relaxed text-neutral-700" id={`${id}-help`}>{helperText}</p>}
      {error && <p className="mt-2 text-sm font-medium text-caution-800" id={`${id}-error`}>{error}</p>}
    </Container>
  );
}
