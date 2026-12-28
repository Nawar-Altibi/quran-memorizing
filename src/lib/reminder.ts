import { handToPhone, onPhone } from './native';
import { dateKey } from './scheduler';

/** A daily calendar event at a local time. Works on any phone without a server or push permission. */
export function reminderIcs(time: string, start = new Date()): string {
  const day = dateKey(start).replaceAll('-', '');
  const at = `${day}T${time.replace(':', '')}00`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wird//AR',
    'BEGIN:VEVENT',
    `UID:wird-daily-${day}@wird`,
    `DTSTAMP:${start.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${at}`,
    'DURATION:PT20M',
    'RRULE:FREQ=DAILY',
    'SUMMARY:وِردك من القرآن',
    'DESCRIPTION:قنديل اليوم ينتظرك.',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:وِردك من القرآن',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** The app opens the phone's calendar on it; a browser can only download the file. */
export async function downloadReminder(time: string) {
  const file = new Blob([reminderIcs(time)], { type: 'text/calendar;charset=utf-8' });
  if (onPhone) return void (await handToPhone('open', file, 'wird.ics'));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = 'wird.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
