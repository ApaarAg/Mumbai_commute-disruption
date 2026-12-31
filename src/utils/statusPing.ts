/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PingTone = 'casual' | 'formal' | 'hinglish';
export type PingFormat = 'whatsapp' | 'slack' | 'sms';

export const SMS_LIMIT = 160;

export interface PingDetails {
  origin: string;
  destination: string;
  travelTime: string;
  verdict: string;
  delay: string;
  action: string;
  departure?: string;
  advisories: string[];
}

function hinglishStatus(verdict: string): string {
  switch (verdict) {
    case 'NO IMPACT': return 'Route clear hai';
    case 'MINOR DELAY': return 'Thoda delay hai';
    case 'REROUTE NEEDED': return 'Dusra route lena padega';
    default: return verdict;
  }
}

/** Builds the ready-to-send message for one channel in the chosen tone. */
export function formatStatusPing(d: PingDetails, format: PingFormat, tone: PingTone): string {
  const route = `${d.origin} → ${d.destination}`;
  if (tone === 'hinglish') {
    const status = `${hinglishStatus(d.verdict)} (${d.delay})`;
    const departure = d.departure ? `${d.departure} ko niklo.` : '';
    if (format === 'sms') {
      // Keep complete timings and route codes. Drop optional text as a unit.
      const summary = `${d.origin}->${d.destination} ${d.travelTime}: ${status}.`;
      const parts = [summary, departure, d.action.replace(/—/g, '-')].filter(Boolean);
      while (parts.length > 1 && parts.join(' ').length > SMS_LIMIT) parts.pop();
      const text = parts.join(' ');
      return text.length <= SMS_LIMIT ? text : `${d.travelTime}: ${status}.`.slice(0, SMS_LIMIT);
    }
    const slack = format === 'slack';
    return [
      `${slack ? ':train:' : '🚆'} *${route}* | ${d.travelTime}`,
      `${slack ? '•' : '⏱️'} ${status}`,
      `${slack ? '•' : '✅'} *Ab kya karein?* ${d.action}`,
      ...(departure ? [`${slack ? '•' : '🕒'} ${departure}`] : []),
      ...d.advisories.map((a) => `${slack ? '•' : '⚠️'} *Dhyaan rahe:* ${a}`),
    ].join('\n');
  }

  const formal = tone === 'formal';
  const heading = formal ? 'Commute advisory' : 'Commute heads-up';

  if (format === 'sms') {
    // "->" instead of "→": one non-GSM character shrinks an SMS segment to 70.
    const text = [
      `${formal ? 'Advisory' : 'FYI'} ${d.origin}->${d.destination} ${d.travelTime}: ${d.verdict} (${d.delay}).`,
      d.departure ? `Leave ${d.departure}.` : '',
      d.advisories.length ? `Alerts: ${d.advisories.length}.` : '',
      d.action,
    ].filter(Boolean).join(' ').replace(/—/g, '-');
    return text.length > SMS_LIMIT ? `${text.slice(0, SMS_LIMIT - 3).trimEnd()}...` : text;
  }

  if (format === 'slack') {
    return [
      `:train: *${heading}: ${route}*`,
      `• *Time:* ${d.travelTime}`,
      `• *Status:* ${d.verdict} (${d.delay})`,
      `• *${formal ? 'Recommended action' : 'Plan'}:* ${d.action}`,
      ...(d.departure ? [`• *Departure:* ${d.departure}`] : []),
      ...d.advisories.map((a) => `• *Advisory:* ${a}`),
    ].join('\n');
  }

  return [
    `🚆 *${heading}*`,
    `📍 ${route} at ${d.travelTime}`,
    `⏱️ *${d.verdict}* (${d.delay})`,
    `✅ ${formal ? 'Recommended action: ' : ''}${d.action}`,
    ...(d.departure ? [`🕒 Departure: ${d.departure}`] : []),
    ...d.advisories.map((a) => `⚠️ ${a}`),
  ].join('\n');
}
