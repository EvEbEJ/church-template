import { useRef, useState } from 'react';
import FormField from '../forms/FormField.jsx';
import FormStatus from '../forms/FormStatus.jsx';
import Select from '../forms/Select.jsx';
import { describedBy, inputClasses, isValidEmail } from '../forms/formUtils.js';

const topicOptions = [
  'General question',
  'Plan a visit',
  'Get involved in a ministry',
  'Volunteer',
  'Pastoral care',
  'Facilities or weddings',
  'Website feedback',
  'Other',
].map((topic) => ({ value: topic, label: topic }));

const fieldOrder = ['name', 'email', 'phone', 'topic', 'ministry', 'message'];
const fieldLabels = {
  name: 'Name',
  email: 'Email',
  phone: 'Phone',
  topic: 'Topic',
  ministry: 'Ministry',
  message: 'Message',
};

function validateField(name, value, values, ministries, ministryLoading) {
  const trimmed = value.trim();
  if (name === 'name' && !trimmed) return 'Please enter your name.';
  if (name === 'email' && !trimmed) return 'Please enter your email address.';
  if (name === 'email' && trimmed && !isValidEmail(trimmed)) return 'Enter a valid email address.';
  if (name === 'topic' && !trimmed) return 'Please choose a topic.';
  if (name === 'ministry' && trimmed && !ministryLoading && !ministries.some((item) => item.slug === trimmed)) {
    return 'Choose a ministry from the list.';
  }
  if (name === 'message' && !trimmed) return 'Please enter a message.';
  if (name === 'name' && (value.length > 200 || /[\r\n]/.test(value))) return 'Name must be 200 characters or fewer and cannot include a line break.';
  if (name === 'email' && (value.length > 254 || /[\r\n]/.test(value))) return 'Email must be 254 characters or fewer and cannot include a line break.';
  if (name === 'phone' && value.length > 50) return 'Phone must be 50 characters or fewer.';
  if (name === 'message' && value.length > 2000) return 'Message must be 2,000 characters or fewer.';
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

export default function MessageForm({ initialValues, ministries, ministryError, ministryLoading, phone }) {
  const defaultValues = {
    name: '',
    email: '',
    phone: '',
    topic: initialValues.topic || '',
    ministry: initialValues.ministry || '',
    message: '',
  };
  const [values, setValues] = useState(defaultValues);
  const [errors, setErrors] = useState({});
  const [summaryErrors, setSummaryErrors] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const formRef = useRef(null);
  const fieldRefs = useRef({});

  const setFieldValue = (name, value) => {
    const nextValues = {
      ...values,
      [name]: value,
      ...(name === 'topic' && value !== 'Get involved in a ministry' ? { ministry: '' } : {}),
    };
    setValues(nextValues);
    setErrors((current) => {
      const nextErrors = { ...current };
      for (const field of name === 'topic' ? ['topic', 'ministry'] : [name]) {
        const message = validateField(field, nextValues[field] || '', nextValues, ministries, ministryLoading);
        if (message) nextErrors[field] = message;
        else delete nextErrors[field];
      }
      return nextErrors;
    });
    setSummaryErrors(null);
    setSubmitError('');
  };

  const validate = () => {
    const nextErrors = {};
    for (const field of fieldOrder) {
      if (field === 'ministry' && values.topic !== 'Get involved in a ministry') continue;
      const message = validateField(field, values[field] || '', values, ministries, ministryLoading);
      if (message) nextErrors[field] = message;
    }
    return nextErrors;
  };

  const focusFirstInvalid = (nextErrors) => {
    const firstInvalid = fieldOrder.find((field) => nextErrors[field] && (field !== 'ministry' || values.topic === 'Get involved in a ministry'));
    if (firstInvalid) fieldRefs.current[firstInvalid]?.focus();
  };

  const handleBlur = (field) => {
    const message = validateField(field, values[field] || '', values, ministries, ministryLoading);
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
      const response = await fetch('/api/contact', {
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
            setSubmitError(result.error || 'We could not send your message. Please try again.');
          }
        } else {
          setSubmitError(result.error || 'We could not send your message. Please try again.');
        }
        return;
      }
      setSuccess(true);
    } catch {
      setSubmitError('We could not send your message right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnother = () => {
    setValues({ ...defaultValues });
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
        <FormStatus kind="success" message="Thank you for reaching out. Someone from Trinity Chapel will be in touch soon." title="Your message has been sent." />
        <button className="min-h-12 rounded-full bg-primary-900 px-6 py-3 font-medium text-neutral-100 hover:bg-primary-800" onClick={handleAnother} type="button">
          Send another message
        </button>
      </div>
    );
  }

  const ministryOptions = ministries.map((item) => ({ value: item.slug, label: item.name }));

  return (
    <form className="space-y-6" noValidate onSubmit={handleSubmit} ref={formRef}>
      <input aria-hidden="true" autoComplete="off" className="absolute -left-[10000px] h-px w-px" name="website" tabIndex="-1" type="text" />
      <input name="submittedAt" type="hidden" value={startedAt} />
      {summaryErrors && (
        <FormStatus errors={summaryErrors} kind="error" title="Please review the following fields." />
      )}
      {submitError && <FormStatus kind="error" message={submitError} phone={phone} />}
      {ministryError && values.topic === 'Get involved in a ministry' && (
        <p className="rounded-lg border border-warning-700 bg-warning-200 p-4 text-neutral-900">
          We could not load ministry choices. You can still send your message without selecting one.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField error={errors.name} id="message-name" label="Name" required>
          <input
            aria-describedby={describedBy('message-name', '', errors.name)}
            aria-invalid={Boolean(errors.name) || undefined}
            autoComplete="name"
            className={inputClasses}
            id="message-name"
            maxLength={200}
            name="name"
            onBlur={() => handleBlur('name')}
            onChange={(event) => setFieldValue('name', event.target.value)}
            ref={(element) => { fieldRefs.current.name = element; }}
            required
            value={values.name}
          />
        </FormField>
        <FormField error={errors.email} id="message-email" label="Email" required>
          <input
            aria-describedby={describedBy('message-email', '', errors.email)}
            aria-invalid={Boolean(errors.email) || undefined}
            autoComplete="email"
            className={inputClasses}
            id="message-email"
            maxLength={254}
            name="email"
            onBlur={() => handleBlur('email')}
            onChange={(event) => setFieldValue('email', event.target.value)}
            ref={(element) => { fieldRefs.current.email = element; }}
            required
            type="email"
            value={values.email}
          />
        </FormField>
        <FormField error={errors.phone} id="message-phone" label="Phone">
          <input
            aria-describedby={describedBy('message-phone', '', errors.phone)}
            aria-invalid={Boolean(errors.phone) || undefined}
            autoComplete="tel"
            className={inputClasses}
            id="message-phone"
            maxLength={50}
            name="phone"
            onBlur={() => handleBlur('phone')}
            onChange={(event) => setFieldValue('phone', event.target.value)}
            ref={(element) => { fieldRefs.current.phone = element; }}
            type="tel"
            value={values.phone}
          />
        </FormField>
        <FormField error={errors.topic} id="message-topic" label="Topic" required>
          <Select
            describedBy={describedBy('message-topic', '', errors.topic)}
            id="message-topic"
            invalid={Boolean(errors.topic)}
            name="topic"
            onBlur={() => handleBlur('topic')}
            onChange={(event) => setFieldValue('topic', event.target.value)}
            options={topicOptions}
            ref={(element) => { fieldRefs.current.topic = element; }}
            required
            value={values.topic}
          />
        </FormField>
        {values.topic === 'Get involved in a ministry' && (
          <FormField error={errors.ministry} id="message-ministry" label="Ministry">
            <Select
              describedBy={describedBy('message-ministry', '', errors.ministry)}
              disabled={ministryLoading || Boolean(ministryError)}
              id="message-ministry"
              invalid={Boolean(errors.ministry)}
              name="ministry"
              onBlur={() => handleBlur('ministry')}
              onChange={(event) => setFieldValue('ministry', event.target.value)}
              options={ministryOptions}
              placeholder={ministryLoading ? 'Loading ministries...' : 'Choose a ministry'}
              ref={(element) => { fieldRefs.current.ministry = element; }}
              value={values.ministry}
            />
          </FormField>
        )}
      </div>

      <FormField error={errors.message} id="message-body" label="Message" required>
        <textarea
          aria-describedby={describedBy('message-body', '', errors.message, 'message-count')}
          aria-invalid={Boolean(errors.message) || undefined}
          className={`${inputClasses} min-h-40 resize-y`}
          id="message-body"
          maxLength={2000}
          name="message"
          onBlur={() => handleBlur('message')}
          onChange={(event) => setFieldValue('message', event.target.value)}
          ref={(element) => { fieldRefs.current.message = element; }}
          required
          rows={6}
          value={values.message}
        />
        <p aria-atomic="true" aria-live="polite" className="mt-2 text-right text-sm text-neutral-700" id="message-count">
          {values.message.length}/2,000 characters
        </p>
      </FormField>

      <button
        className="min-h-12 rounded-full bg-primary-900 px-7 py-3 font-medium text-neutral-100 hover:bg-primary-800 disabled:cursor-wait disabled:opacity-70"
        disabled={submitting}
        type="submit"
      >
        {submitting ? 'Sending...' : 'Send message'}
      </button>
    </form>
  );
}
