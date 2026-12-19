const fs = require('node:fs/promises');
const path = require('node:path');
const nodemailer = require('nodemailer');
const ministries = require('../data/ministries.json');

const contactTopics = [
  'General question',
  'Plan a visit',
  'Get involved in a ministry',
  'Volunteer',
  'Pastoral care',
  'Facilities or weddings',
  'Website feedback',
  'Other',
];
const privacyOptions = ['prayer-team', 'pastoral-staff', 'church-prayer-list'];
const submissionDirectory = path.join(__dirname, '../data/submissions');

function validatePayload(type, payload) {
  const isPrayer = type === 'prayer';
  const fields = isPrayer
    ? ['name', 'email', 'request', 'privacy']
    : ['name', 'email', 'phone', 'topic', 'ministry', 'message'];
  const allowedFields = new Set([...fields, 'website', 'submittedAt']);
  const errors = {};
  const data = {};

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { data, errors: { _form: 'Please submit a valid form.' } };
  }

  if (Object.keys(payload).some((field) => !allowedFields.has(field))) {
    errors._form = 'The submission contains unexpected fields.';
  }

  for (const field of fields) {
    const rawValue = payload[field];
    const optional = (isPrayer && ['name', 'email'].includes(field))
      || (!isPrayer && ['phone', 'ministry'].includes(field));

    if (rawValue === undefined && optional) {
      data[field] = '';
      continue;
    }

    if (typeof rawValue !== 'string') {
      errors[field] = optional ? 'Enter a valid value.' : 'This field is required.';
      continue;
    }

    if (['name', 'email', 'topic'].includes(field) && /[\r\n]/.test(rawValue)) {
      errors[field] = 'Line breaks are not allowed.';
      continue;
    }

    const value = rawValue.trim();
    data[field] = value;
    const required = !optional;
    if (required && !value) {
      errors[field] = 'This field is required.';
      continue;
    }
    if (!value && optional) continue;

    if (field === 'name' && value.length > 200) errors[field] = 'Must be 200 characters or fewer.';
    if (field === 'email') {
      if (value.length > 254) errors[field] = 'Must be 254 characters or fewer.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field] = 'Enter a valid email address.';
    }
    if (field === 'phone' && value.length > 50) errors[field] = 'Must be 50 characters or fewer.';
    if (['message', 'request'].includes(field) && value.length > 2000) {
      errors[field] = 'Must be 2,000 characters or fewer.';
    }
    if (field === 'topic' && !contactTopics.includes(value)) errors[field] = 'Choose a valid topic.';
    if (field === 'ministry' && !ministries.some((ministry) => ministry.slug === value)) {
      errors[field] = 'Choose a valid ministry.';
    }
    if (field === 'privacy' && !privacyOptions.includes(value)) errors[field] = 'Choose a valid privacy option.';
  }

  if (!isPrayer && data.ministry && !errors.ministry && data.topic !== 'Get involved in a ministry') {
    errors.ministry = 'A ministry can only be selected for ministry inquiries.';
  }
  return { data, errors };
}

function isHoneypotFilled(payload) {
  const honeypot = payload?.website;
  return typeof honeypot === 'string' ? Boolean(honeypot.trim()) : Boolean(honeypot);
}

function hasElapsedMinimumTime(payload) {
  const submittedAt = Number(payload?.submittedAt);
  const elapsed = Date.now() - submittedAt;
  return Number.isFinite(submittedAt)
    && submittedAt > 0
    && elapsed >= 3000;
}

function getMailConfiguration(type) {
  const recipient = type === 'prayer' ? process.env.PRAYER_TO_EMAIL : process.env.CONTACT_TO_EMAIL;
  const configuration = {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM,
    recipient,
  };
  const complete = configuration.host
    && Number.isInteger(configuration.port)
    && configuration.port > 0
    && configuration.user
    && configuration.pass
    && configuration.from
    && configuration.recipient;
  return { configuration, complete };
}

async function appendSubmission(type, data) {
  await fs.mkdir(submissionDirectory, { recursive: true, mode: 0o700 });
  await fs.chmod(submissionDirectory, 0o700);
  const record = { timestamp: new Date().toISOString(), type, ...data };
  const file = path.join(submissionDirectory, `${type}.jsonl`);
  await fs.appendFile(
    file,
    `${JSON.stringify(record)}\n`,
    { encoding: 'utf8', mode: 0o600 },
  );
  await fs.chmod(file, 0o600);
  return record;
}

async function deliverSubmission(type, data) {
  const { configuration, complete } = getMailConfiguration(type);
  if (!complete) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Email delivery is not configured.');
    }
    console.info(`[${type}] Development submission: ${JSON.stringify(data)}`);
    return;
  }

  const transport = nodemailer.createTransport({
    host: configuration.host,
    port: configuration.port,
    secure: configuration.port === 465,
    auth: { user: configuration.user, pass: configuration.pass },
  });
  const text = Object.entries(data)
    .map(([field, value]) => `${field}: ${value || '(not provided)'}`)
    .join('\n');

  await transport.sendMail({
    from: configuration.from,
    to: configuration.recipient,
    ...(data.email ? { replyTo: data.email } : {}),
    subject: type === 'prayer' ? 'Trinity Chapel prayer request' : 'Trinity Chapel contact form submission',
    text,
  });
}

function createSubmitHandler(type) {
  return async function submit(req, res) {
    if (isHoneypotFilled(req.body)) {
      return res.json({ success: true, message: 'Submission received.' });
    }

    const { data, errors } = validatePayload(type, req.body);
    if (Object.keys(errors).length) {
      return res.status(400).json({ errors });
    }

    if (!hasElapsedMinimumTime(req.body)) {
      return res.status(400).json({
        errors: { submittedAt: 'Please wait a moment before submitting the form.' },
      });
    }

    let record;
    try {
      record = await appendSubmission(type, data);
    } catch {
      return res.status(500).json({
        error: 'We could not safely store your submission. Please try again.',
      });
    }

    try {
      await deliverSubmission(type, data);
    } catch {
      return res.status(502).json({
        error: 'We could not send your submission right now. Please try again.',
      });
    }

    return res.status(201).json({
      success: true,
      message: type === 'prayer' ? 'Your prayer request has been received.' : 'Your message has been sent.',
      timestamp: record.timestamp,
    });
  };
}

module.exports = {
  createSubmitHandler,
  hasElapsedMinimumTime,
  isHoneypotFilled,
  validatePayload,
};
