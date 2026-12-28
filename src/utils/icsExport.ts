/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface IcsTripEvent {
  origin: string;
  destination: string;
  departureTime: string; // e.g. "08:30 AM" or "21:30"
  arrivalTime: string;   // e.g. "09:15 AM" or "22:15"
  date?: string;         // YYYY-MM-DD or defaults to today
  summary?: string;
  description?: string;
}

/**
 * Parses time string (e.g. "08:30 AM", "21:30") into { hours, minutes } in 24-hr format.
 */
function parseTimeToHoursMins(timeStr: string): { hours: number; minutes: number } {
  if (!timeStr) return { hours: 8, minutes: 30 };
  const upper = timeStr.trim().toUpperCase();
  const isPm = upper.includes('PM');
  const isAm = upper.includes('AM');
  const clean = upper.replace(/AM|PM/g, '').trim();
  const [hStr, mStr] = clean.split(':');
  let hours = parseInt(hStr, 10);
  let minutes = parseInt(mStr || '0', 10);
  if (isNaN(hours)) hours = 8;
  if (isNaN(minutes)) minutes = 0;

  if (isPm && hours < 12) hours += 12;
  if (isAm && hours === 12) hours = 0;
  return { hours, minutes };
}

/**
 * Generates an iCalendar (.ics) string for the commute trip with Asia/Kolkata timezone awareness and midnight rollover handling.
 */
export function generateIcsContent(event: IcsTripEvent): string {
  const baseDate = event.date ? new Date(event.date) : new Date();
  if (isNaN(baseDate.getTime())) {
    baseDate.setTime(Date.now());
  }

  const dep = parseTimeToHoursMins(event.departureTime);
  const arr = parseTimeToHoursMins(event.arrivalTime);

  const start = new Date(baseDate);
  start.setHours(dep.hours, dep.minutes, 0, 0);

  const end = new Date(baseDate);
  end.setHours(arr.hours, arr.minutes, 0, 0);

  // Midnight rollover handling: if end time is earlier than or equal to start time, push end to next day
  if (end.getTime() <= start.getTime()) {
    end.setDate(end.getDate() + 1);
  }

  const formatDate = (d: Date) => {
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };

  const nowStamp = formatDate(new Date());
  const dtStart = formatDate(start);
  const dtEnd = formatDate(end);

  const summary = event.summary || `Commute: ${event.origin} to ${event.destination}`;
  const description = event.description || `AURA Mumbai Commute Intelligence Trip Planner. Origin: ${event.origin}, Destination: ${event.destination}. Departure: ${event.departureTime}, Arrival: ${event.arrivalTime}.`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AURA Mumbai Commute Intelligence//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Kolkata',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0530',
    'TZOFFSETTO:+0530',
    'TZNAME:IST',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:aura-commute-${Date.now()}@mumbai.ai`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;TZID=Asia/Kolkata:${dtStart.replace('Z', '')}`,
    `DTEND;TZID=Asia/Kolkata:${dtEnd.replace('Z', '')}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
    `LOCATION:${event.origin} to ${event.destination}, Mumbai`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'DESCRIPTION:Reminder: Commute departing in 15 minutes',
    'ACTION:DISPLAY',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}

/**
 * Triggers browser download of the .ics calendar file.
 */
export function downloadIcsFile(event: IcsTripEvent): void {
  const content = generateIcsContent(event);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `AURA_Commute_${event.origin.replace(/\s+/g, '_')}_to_${event.destination.replace(/\s+/g, '_')}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
