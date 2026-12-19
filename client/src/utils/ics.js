function escapeIcsText(value = '') {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsDateTime(date, time) {
  const datePart = date.replaceAll('-', '');
  if (!time) return { property: 'VALUE=DATE', value: datePart };

  const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) throw new Error(`Invalid event time: ${time}`);
  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === 'PM') hour += 12;
  return {
    property: '',
    value: `${datePart}T${String(hour).padStart(2, '0')}${match[2]}00`,
  };
}

function weeklyRule(recurring = '') {
  const dayCodes = {
    sunday: 'SU',
    monday: 'MO',
    tuesday: 'TU',
    wednesday: 'WE',
    thursday: 'TH',
    friday: 'FR',
    saturday: 'SA',
  };
  const match = recurring.match(/(?:every|each)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/i);
  if (match) return `FREQ=WEEKLY;BYDAY=${dayCodes[match[1].toLowerCase()]}`;
  if (/\bweekly\b/i.test(recurring)) return 'FREQ=WEEKLY';
  return '';
}

export function buildEventIcs(event, now = new Date()) {
  const start = formatIcsDateTime(event.date, event.startTime);
  const end = formatIcsDateTime(event.date, event.endTime);
  const timestamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Trinity Chapel//Events//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(event.slug)}@trinitychapel.example`,
    `DTSTAMP:${timestamp}`,
    `${start.property ? `DTSTART;${start.property}` : 'DTSTART'}:${start.value}`,
    `${end.property ? `DTEND;${end.property}` : 'DTEND'}:${end.value}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `LOCATION:${escapeIcsText([event.location, event.address].filter(Boolean).join(', '))}`,
    `DESCRIPTION:${escapeIcsText(event.summary)}`,
  ];
  const recurrence = weeklyRule(event.recurring || '');
  if (recurrence) lines.push(`RRULE:${recurrence}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function downloadEventIcs(event) {
  const calendar = buildEventIcs(event);
  const blob = new Blob([calendar], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${event.slug}.ics`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
