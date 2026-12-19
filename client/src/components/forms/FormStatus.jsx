import { useEffect, useRef } from 'react';

export default function FormStatus({ errors, kind, message, phone, title }) {
  const statusRef = useRef(null);
  const success = kind === 'success';

  useEffect(() => {
    if (success) statusRef.current?.focus();
  }, [success]);

  return (
    <div
      className={`rounded-xl border p-5 ${
        success
          ? 'border-success-700 bg-success-200 text-neutral-900'
          : 'border-caution-700 bg-caution-200 text-neutral-900'
      }`}
      ref={statusRef}
      role={success ? 'status' : 'alert'}
      tabIndex={success ? -1 : undefined}
    >
      {title && <h3 className="text-lg font-bold">{title}</h3>}
      {message && <p className={title ? 'mt-2 leading-relaxed' : 'leading-relaxed'}>{message}</p>}
      {errors && (
        <ul className={`${title || message ? 'mt-2' : ''} list-disc space-y-1 pl-5`}>
          {Object.entries(errors).map(([field, error]) => (
            <li key={field}>{error}</li>
          ))}
        </ul>
      )}
      {phone && (
        <p className="mt-2 leading-relaxed">
          You can also call{' '}
          <a className="font-medium underline underline-offset-2" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
            {phone}
          </a>.
        </p>
      )}
    </div>
  );
}
