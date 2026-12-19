import { useRef, useState } from 'react';
import FormField from '../forms/FormField.jsx';
import FormStatus from '../forms/FormStatus.jsx';
import { describedBy, inputClasses, isValidEmail } from '../forms/formUtils.js';

const privacyOptions = [
  { value: 'prayer-team', label: 'Share with the prayer team only' },
  { value: 'pastoral-staff', label: 'Share with the pastoral staff only' },
  { value: 'church-prayer-list', label: "Okay to share in the church's prayer list" },
];

const fieldOrder = ['name', 'email', 'request', 'privacy'];
const fieldLabels = { name: 'Name', email: 'Email', request: 'Request', privacy: 'Privacy' };

function validateField(name, value) {
  const trimmed = value.trim();
  if (name === 'email' && trimmed && !isValidEmail(trimmed)) return 'Enter a valid email address.';
  if (name === 'name' && (value.length > 200 || /[\r\n]/.test(value))) return 'Name must be 200 characters or fewer and cannot include a line break.';
  if (name === 'email' && (value.length > 254 || /[\r\n]/.test(value))) return 'Email must be 254 characters or fewer and cannot include a line break.';
  if (name === 'request' && !trimmed) return 'Please enter your prayer request.';
  if (name === 'request' && value.length > 2000) return 'Request must be 2,000 characters or fewer.';
  if (name === 'privacy' && !trimmed) return 'Please choose how your request may be shared.';
  if (name === 'privacy' && !privacyOptions.some((option) => option.value === trimmed)) return 'Choose a privacy option from the list.';
  return '';
}

function errorSummary(errors) {
  return Object.fromEntries(
    Object.entries(errors).map(([field, message]) => [
      field,
      `${fieldLabels[field] || 'Form'}: ${message}`,
    ]),
  );
}

export default function PrayerForm({ phone }) {
  const [values, setValues] = useState({
    name: '',
    email: '',
    request: '',
    privacy: 'prayer-team',
  });
  const [errors, setErrors] = useState({});
  const [summaryErrors, setSummaryErrors] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const formRef = useRef(null);
  const fieldRefs = useRef({});

  const setFieldValue = (name, value) => {
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);
    setErrors((current) => {
      const next = { ...current };
      const message = validateField(name, value);
      if (message) next[name] = message;
      else delete next[name];
      return next;
    });
    setSummaryErrors(null);
    setSubmitError('');
  };

  const validate = () => {
    const nextErrors = {};
    for (const field of fieldOrder) {
      const message = validateField(field, values[field]);
      if (message) nextErrors[field] = message;
    }
    return nextErrors;
  };

  const focusFirstInvalid = (nextErrors) => {
    const firstInvalid = fieldOrder.find((field) => nextErrors[field]);
    if (firstInvalid) fieldRefs.current[firstInvalid]?.focus();
  };

  const handleBlur = (field) => {
    const message = validateField(field, values[field]);
    setErrors((current) => {
      const next = { ...current };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setSummaryErrors(errorSummary(nextErrors));
      focusFirstInvalid(nextErrors);
      return;
    }

    setSummaryErrors(null);
    setSubmitError('');
    setSubmitting(true);
    try {
      const payload = Object.fromEntries(new FormData(formRef.current).entries());
      const response = await fetch('/api/prayer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.errors) {
          const serverErrors = Object.fromEntries(
            Object.entries(result.errors).filter(([field]) => fieldOrder.includes(field)),
          );
          if (Object.keys(serverErrors).length) {
            setErrors((current) => ({ ...current, ...serverErrors }));
            setSummaryErrors(errorSummary(serverErrors));
            focusFirstInvalid(serverErrors);
          } else {
            setSubmitError(result.error || 'We could not send your prayer request. Please try again.');
          }
        } else {
          setSubmitError(result.error || 'We could not send your prayer request. Please try again.');
        }
        return;
      }
      setSuccess(true);
    } catch {
      setSubmitError('We could not send your prayer request right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnother = () => {
    setValues({ name: '', email: '', request: '', privacy: 'prayer-team' });
    setErrors({});
    setSummaryErrors(null);
    setSubmitError('');
    setStartedAt(Date.now());
    formRef.current?.reset();
    setSuccess(false);
    requestAnimationFrame(() => fieldRefs.current.name?.focus());
  };

  if (success) {
    return (
      <div className="space-y-5">
        <FormStatus kind="success" message="Thank you for trusting us with your request. We will hold it with care." title="Your prayer request has been received." />
        <button className="min-h-12 rounded-full bg-primary-900 px-6 py-3 font-medium text-neutral-100 hover:bg-primary-800" onClick={handleAnother} type="button">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form className="space-y-6" noValidate onSubmit={handleSubmit} ref={formRef}>
      <input aria-hidden="true" autoComplete="off" className="absolute -left-[10000px] h-px w-px" name="website" tabIndex="-1" type="text" />
      <input name="submittedAt" type="hidden" value={startedAt} />
      {summaryErrors && (
        <FormStatus errors={summaryErrors} kind="error" title="Please review the following fields." />
      )}
      {submitError && <FormStatus kind="error" message={submitError} phone={phone} />}

      <p className="leading-relaxed text-neutral-700">
        You do not have to carry everything alone. Share only what feels right, and our church community will pray with care.
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField error={errors.name} id="prayer-name" label="Name">
          <input
            aria-describedby={describedBy('prayer-name', '', errors.name)}
            aria-invalid={Boolean(errors.name) || undefined}
            autoComplete="name"
            className={inputClasses}
            id="prayer-name"
            maxLength={200}
            name="name"
            onBlur={() => handleBlur('name')}
            onChange={(event) => setFieldValue('name', event.target.value)}
            ref={(element) => { fieldRefs.current.name = element; }}
            value={values.name}
          />
        </FormField>
        <FormField error={errors.email} helperText="Only if you'd like us to follow up" id="prayer-email" label="Email">
          <input
            aria-describedby={describedBy('prayer-email', "Only if you'd like us to follow up", errors.email)}
            aria-invalid={Boolean(errors.email) || undefined}
            autoComplete="email"
            className={inputClasses}
            id="prayer-email"
            maxLength={254}
            name="email"
            onBlur={() => handleBlur('email')}
            onChange={(event) => setFieldValue('email', event.target.value)}
            ref={(element) => { fieldRefs.current.email = element; }}
            type="email"
            value={values.email}
          />
        </FormField>
      </div>

      <FormField error={errors.request} id="prayer-request" label="Request" required>
        <textarea
          aria-describedby={describedBy('prayer-request', '', errors.request, 'prayer-count')}
          aria-invalid={Boolean(errors.request) || undefined}
          className={`${inputClasses} min-h-40 resize-y`}
          id="prayer-request"
          maxLength={2000}
          name="request"
          onBlur={() => handleBlur('request')}
          onChange={(event) => setFieldValue('request', event.target.value)}
          ref={(element) => { fieldRefs.current.request = element; }}
          required
          rows={6}
          value={values.request}
        />
        <p aria-atomic="true" aria-live="polite" className="mt-2 text-right text-sm text-neutral-700" id="prayer-count">
          {values.request.length}/2,000 characters
        </p>
      </FormField>

      <FormField as="fieldset" error={errors.privacy} id="prayer-privacy" label="Privacy" required>
        <div className="space-y-3">
          {privacyOptions.map((option, index) => (
            <label className="flex min-h-8 items-start gap-3 text-neutral-800" key={option.value}>
              <input
                aria-describedby={describedBy('prayer-privacy', '', errors.privacy)}
                aria-invalid={Boolean(errors.privacy) || undefined}
                className="mt-1 h-4 w-4 accent-primary-800"
                name="privacy"
                onBlur={() => handleBlur('privacy')}
                onChange={(event) => setFieldValue('privacy', event.target.value)}
                ref={index === 0 ? (element) => { fieldRefs.current.privacy = element; } : undefined}
                required
                type="radio"
                value={option.value}
                checked={values.privacy === option.value}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </FormField>

      <p className="rounded-lg border border-warning-700 bg-warning-200 p-4 leading-relaxed text-neutral-900">
        If this is an emergency, please call 911.
      </p>

      <button
        className="min-h-12 rounded-full bg-primary-900 px-7 py-3 font-medium text-neutral-100 hover:bg-primary-800 disabled:cursor-wait disabled:opacity-70"
        disabled={submitting}
        type="submit"
      >
        {submitting ? 'Sending...' : 'Share prayer request'}
      </button>
    </form>
  );
}
